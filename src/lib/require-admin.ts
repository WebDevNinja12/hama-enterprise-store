import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/**
 * Admin access: NextAuth session cookie is the source of truth.
 * Client-supplied sessionId is never required for authorization.
 */
export async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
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
    /* DB hiccup — still trust JWT if present */
  }

  return { ok: true as const, session, response: null };
}
