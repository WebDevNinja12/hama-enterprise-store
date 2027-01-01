import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Admin access: NextAuth session cookie is the source of truth.
 * Client-supplied sessionId is never required for authorization.
 * Returns 401 when unauthenticated, 403 when authenticated but not admin.
 */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Authentication required" },
        { status: 401 }
      ),
      session: null,
    };
  }

  if (session.user.role !== "ADMIN") {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Admin access required" },
        { status: 403 }
      ),
      session: null,
    };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { id: true, role: true, email: true },
    });
    if (!user || user.role !== "ADMIN") {
      return {
        ok: false as const,
        response: NextResponse.json(
          { error: "Admin access revoked" },
          { status: 403 }
        ),
        session: null,
      };
    }
  } catch {
    /* DB hiccup — still trust JWT role if present; avoid lockout on transient DB errors */
  }

  return { ok: true as const, session, response: null };
}
