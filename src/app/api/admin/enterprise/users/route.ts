import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/** Alias of /api/enterprise/users — portal calls /api/admin/enterprise/users */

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

export async function GET(req: NextRequest) {
  const auth = authorized(req);
  if (auth === "missing") {
    return NextResponse.json(
      { error: "ADMIN_SERVICE_KEY not configured" },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }
  if (auth === "bad") {
    return NextResponse.json(
      { error: "Unauthorized — provide ADMIN_SERVICE_KEY" },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const admins = await prisma.user.findMany({
      where: { role: "ADMIN" },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        emailVerified: true,
        lastActiveAt: true,
        createdAt: true,
      },
    });

    const users = admins.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name || u.email,
      role: u.role,
      isActive: true,
      status: "ACTIVE",
      emailVerified: Boolean(u.emailVerified),
      lastActiveAt: u.lastActiveAt,
      createdAt: u.createdAt,
    }));

    return NextResponse.json(
      { users, count: users.length, ok: true, app: "hama-enterprise-store" },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    console.error("[admin/enterprise/users]", e);
    return NextResponse.json(
      { error: "Failed to list users" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = authorized(req);
  if (auth === "missing") {
    return NextResponse.json({ error: "ADMIN_SERVICE_KEY not configured" }, { status: 503 });
  }
  if (auth === "bad") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Portal may call revokePath /api/admin/enterprise/revoke; this route also accepts email actions
  try {
    const body = await req.json().catch(() => ({}));
    const email = String(body.email || "")
      .toLowerCase()
      .trim();
    const action = String(body.action || "REVOKE").toUpperCase();
    if (!email) {
      return NextResponse.json({ error: "email required" }, { status: 400 });
    }
    const user = await prisma.user.findFirst({
      where: { email, role: "ADMIN" },
    });
    if (!user) {
      return NextResponse.json({ ok: true, message: "no store admin" });
    }
    // Soft-note only: store may not have isActive — return acknowledgment
    return NextResponse.json({
      ok: true,
      message:
        action === "REACTIVATE"
          ? "Store has no suspend flag; user remains ADMIN"
          : "Revoke acknowledged (store ADMIN role unchanged — manage in Store admin)",
      email: user.email,
    });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "failed" },
      { status: 500 }
    );
  }
}
