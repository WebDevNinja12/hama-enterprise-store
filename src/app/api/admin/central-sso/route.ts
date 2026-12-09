import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual, randomBytes } from "crypto";
import { encode } from "next-auth/jwt";
import { prisma } from "@/lib/prisma";
import {
  SESSION,
  COOKIE_BASE,
  customerCookieName,
} from "@/lib/session-config";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function sign(payload: string, secret: string) {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

function safeEqual(a: string, b: string) {
  try {
    const ba = Buffer.from(a);
    const bb = Buffer.from(b);
    if (ba.length !== bb.length) return false;
    return timingSafeEqual(ba, bb);
  } catch {
    return false;
  }
}

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    {
      status,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        Pragma: "no-cache",
      },
    }
  );
}

/**
 * Central portal SSO → Store admin (Auth.js JWT) → /admin
 */
export async function GET(req: NextRequest) {
  const serviceSecret = process.env.ADMIN_SERVICE_KEY;
  const authSecret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;

  if (!serviceSecret) {
    return jsonError("ADMIN_SERVICE_KEY not configured on Store", 500);
  }
  if (!authSecret) {
    return jsonError("AUTH_SECRET not configured on Store", 500);
  }

  const sp = req.nextUrl.searchParams;
  const exp = sp.get("exp") || "";
  const nonce = sp.get("nonce") || "";
  const sig = sp.get("sig") || "";

  if (!exp || !sig) {
    return jsonError("Missing token — open Store again from the portal", 401);
  }

  const expNum = Number(exp);
  if (!Number.isFinite(expNum)) {
    return jsonError("Invalid token", 401);
  }

  if (Date.now() > expNum + 2 * 60 * 1000) {
    return jsonError("Token expired — click Open Store admin again from the portal", 401);
  }

  const payload = nonce ? `${exp}.${nonce}` : exp;
  const expected = sign(payload, serviceSecret);
  if (!safeEqual(expected, sig)) {
    const legacy = sign(exp, serviceSecret);
    if (!safeEqual(legacy, sig)) {
      return jsonError(
        "Invalid signature — ADMIN_SERVICE_KEY on portal and Store must be identical",
        401
      );
    }
  }

  let user = await prisma.user.findFirst({
    where: { role: "ADMIN" },
    orderBy: { createdAt: "asc" },
    select: { id: true, email: true, name: true, role: true },
  });

  if (!user) {
    const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if (email) {
      user = await prisma.user.findUnique({
        where: { email },
        select: { id: true, email: true, name: true, role: true },
      });
    }
  }

  if (!user || user.role !== "ADMIN") {
    return jsonError("No ADMIN user in Store database", 500);
  }

  const sid = randomBytes(16).toString("hex");
  const now = Math.floor(Date.now() / 1000);

  try {
    await prisma.adminDeviceSession.updateMany({
      where: { userId: user.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  } catch {
    /* optional */
  }

  try {
    const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
    await prisma.adminDeviceSession.create({
      data: {
        id,
        userId: user.id,
        sessionId: sid,
        deviceLabel: "Central portal SSO",
        lastActiveAt: new Date(),
      },
    });
  } catch {
    /* optional */
  }

  const maxAge = SESSION.JWT_MAX_AGE_SEC;
  const token = await encode({
    token: {
      sub: user.id,
      role: "ADMIN",
      la: now,
      sid,
    },
    secret: authSecret,
    maxAge,
    salt: customerCookieName(),
  });

  const res = NextResponse.redirect(new URL("/admin", req.nextUrl.origin));
  res.cookies.set(customerCookieName(), token, {
    ...COOKIE_BASE,
    maxAge,
  });
  res.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, max-age=0");
  return res;
}
