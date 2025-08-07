import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(request) {
    const token = request.nextauth.token;
    const { pathname } = request.nextUrl;

    const isAuthPage = pathname.startsWith('/signin') || pathname.startsWith('/signup');
    const isProtectedRoute = pathname.startsWith('/dashboard');

    if (token && isAuthPage) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }

    if (!token && isAuthPage) {
      return NextResponse.next();
    }

    if (!token && isProtectedRoute) {
      return NextResponse.rewrite(new URL('/unauthorized', request.url));
    }

    return NextResponse.next();
  },
  {
    callbacks: {
      authorized: ({ token }) => !!token
    }
  }
);

export const config = {
  matcher: ["/dashboard/:path*"]
};
