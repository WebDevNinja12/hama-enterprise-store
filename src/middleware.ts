import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { BAD_BOTS, ALLOWED_BOTS, OPAY_PATH, PAYSTACK_PATH } from "@/lib/session-config";
import { applySecurityHeaders } from "@/lib/security-headers";

/**
 * Edge middleware:
 * - Hide admin UI paths on the public store (404)
 * - Block abusive scrapers; allow search engines + payment webhooks
 * - Apply security headers
 */
export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Public store: never expose admin UI routes (use company-admin portal)
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/administrator") ||
    pathname.startsWith("/dashboard/admin") ||
    pathname === "/login/admin" ||
    pathname === "/auth/admin"
  ) {
    return new NextResponse(null, { status: 404 });
  }

  // Always allow Next internals, public assets, health, webhooks
  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname === "/logo.png" ||
    pathname === "/api/health" ||
    pathname.startsWith("/api/webhooks") ||
    pathname.startsWith("/api/clear-cookies")
  ) {
    const res = NextResponse.next();
    return applySecurityHeaders(res);
  }

  // Payment provider callbacks — do not bot-block
  if (OPAY_PATH.test(pathname) || PAYSTACK_PATH.test(pathname)) {
    const res = NextResponse.next();
    return applySecurityHeaders(res);
  }

  const ua = req.headers.get("user-agent") || "";

  // Empty UA on sensitive public APIs is suspicious
  if (!ua && (pathname.startsWith("/api/register") || pathname.startsWith("/api/auth"))) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (ua && BAD_BOTS.test(ua) && !ALLOWED_BOTS.test(ua)) {
    return new NextResponse("Forbidden", {
      status: 403,
      headers: { "Content-Type": "text/plain" },
    });
  }

  const res = NextResponse.next();
  return applySecurityHeaders(res);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|mp4|webm)$).*)",
  ],
};
