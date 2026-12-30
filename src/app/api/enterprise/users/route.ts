import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "crypto";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";
export const revalidate = 0;

/**
 * Portal → Store: list store ADMIN users (enterprise directory).
 * Auth: ADMIN_SERVICE_KEY via Authorization: Bearer <key> or x-admin-service-key.
 * Portal SSO (/api/admin/central-sso) remains the login bridge; this is directory only.
 */
function authorized(req: NextRequest): boolean {
  const key = process.env.ADMIN_SERVICE_KEY || "";
  if (!key || key.length < 16) return false;
  const hdr =
    req.headers.get("x-admin-service-key") ||
    (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!hdr || hdr.length !== key.length) return false;
  try {
    return timingSafeEqual(Buffer.from(hdr), Buffer.from(key));
  } catch {
    return false;
  }
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) {
    return NextResponse.json(
      { error: "Unauthorized — provide ADMIN_SERVICE_KEY" },
      {
        status: 401,
        headers: { "Cache-Control": "no-store" },
      }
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
        image: true,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        app: "hama-enterprise-store",
        count: admins.length,
        users: admins.map((u) => ({
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          emailVerified: Boolean(u.emailVerified),
          lastActiveAt: u.lastActiveAt,
          createdAt: u.createdAt,
          image: u.image,
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (e) {
    console.error("[enterprise/users]", e);
    return NextResponse.json(
      { error: "Failed to list users" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
