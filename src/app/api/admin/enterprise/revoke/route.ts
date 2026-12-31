import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

function authorized(req: NextRequest): "ok" | "missing" | "bad" {
  const key = process.env.ADMIN_SERVICE_KEY || "";
  if (!key || key.length < 8) return "missing";
  const hdr =
    req.headers.get("x-admin-service-key") ||
    (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!hdr) return "bad";
  try {
    const a = Buffer.from(hdr);
    const b = Buffer.from(key);
    if (a.length !== b.length) return "bad";
    return timingSafeEqual(a, b) ? "ok" : "bad";
  } catch {
    return "bad";
  }
}

/** Portal revokePath for store */
export async function POST(req: NextRequest) {
  const auth = authorized(req);
  if (auth === "missing") {
    return NextResponse.json({ error: "ADMIN_SERVICE_KEY not configured" }, { status: 503 });
  }
  if (auth === "bad") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json().catch(() => ({}));
  const email = String(body.email || "")
    .toLowerCase()
    .trim();
  if (!email) return NextResponse.json({ error: "email required" }, { status: 400 });

  const user = await prisma.user.findFirst({ where: { email } });
  if (!user) {
    return NextResponse.json({ ok: true, message: "no store user" });
  }

  return NextResponse.json({
    ok: true,
    message: "Store revoke acknowledged",
    email: user.email,
  });
}
