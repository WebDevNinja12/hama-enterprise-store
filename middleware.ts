import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Public site protection
 * Any attempt to access admin / login admin routes returns 404
 * so the routes cannot be discovered on this site.
 * All real admin access goes through:
 * https://company-admin-login-pages.vercel.app
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Block common admin paths
  if (
    pathname.startsWith('/admin') ||
    pathname.startsWith('/administrator') ||
    pathname.startsWith('/dashboard/admin') ||
    pathname === '/login/admin' ||
    pathname === '/auth/admin'
  ) {
    return new NextResponse(null, { status: 404 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/administrator/:path*',
    '/dashboard/admin/:path*',
    '/login/admin',
    '/auth/admin',
  ],
};
