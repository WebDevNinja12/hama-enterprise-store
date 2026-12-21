import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  clientIpFromHeaders,
  deviceLabelFromUa,
  ensureAdminDeviceTables,
  clearAllAdminDeviceData,
} from "@/lib/admin-devices";
import {
  checkLoginAllowed,
  recordLoginFailure,
  clearLoginFailures,
} from "@/lib/login-rate-limit";
import { randomBytes } from "crypto";

export async function POST(req: NextRequest) {
  try {
    await ensureAdminDeviceTables().catch(() => {});

    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "").toLowerCase().trim();
    const password = String(body.password || "");
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password required" },
        { status: 400 }
      );
    }

    const ip = clientIpFromHeaders(req.headers);
    const userAgent = req.headers.get("user-agent") || "";
    const limitKey = `admin:${email}`;

    const allowed = await checkLoginAllowed(limitKey);
    if (!allowed.ok) {
      return NextResponse.json(
        { error: "Too many failed attempts. Wait 5 minutes.", code: "LOCKED" },
        { status: 429 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, password: true, role: true, name: true },
    });

    if (!user?.password || user.role !== "ADMIN") {
      await recordLoginFailure(limitKey);
      return NextResponse.json(
        { error: "Invalid admin credentials.", code: "INVALID" },
        { status: 401 }
      );
    }

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      await recordLoginFailure(limitKey);
      return NextResponse.json(
        { error: "Invalid admin credentials.", code: "INVALID" },
        { status: 401 }
      );
    }

    await clearLoginFailures(limitKey);

    // Only wipe device registry when explicitly requested
    if (body.resetDevices === true) {
      await clearAllAdminDeviceData();
    }

    const sessionId = randomBytes(24).toString("hex");
    const label = deviceLabelFromUa(userAgent);
    const id = `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;

    try {
      await prisma.adminDeviceSession.create({
        data: {
          id,
          userId: user.id,
          sessionId,
          userAgent: userAgent.slice(0, 500) || null,
          ip,
          deviceLabel: label,
        },
      });
    } catch {
      /* optional tracking */
    }

    const res = NextResponse.json({
      ok: true,
      sessionId,
      email: user.email,
      unlimited: true,
      reset: body.resetDevices === true,
      message: "Admin session ready.",
    });

    // Cookie is source of truth for browser sessions; sessionId in JSON for legacy clients
    res.cookies.set("store_admin_session", sessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error("[admin/login]", err);
    return NextResponse.json(
      { error: "Login failed. Try again.", detail: String(err) },
      { status: 500 }
    );
  }
}
