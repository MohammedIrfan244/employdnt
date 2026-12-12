import { auth } from "@/auth";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Never redirect API requests to /login; API routes enforce session or API key auth directly
  if (pathname.startsWith("/api/")) {
    return NextResponse.next();
  }

  const session = await auth();
  const isAuthPage = pathname.startsWith("/login") || pathname.startsWith("/register");

  // If user is not logged in and trying to access protected dashboard routes
  if (!session?.user && !isAuthPage) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // If user is logged in and trying to visit login/register, redirect to /today
  if (session?.user && isAuthPage) {
    return NextResponse.redirect(new URL("/today", request.url));
  }

  // If user visits root '/', redirect to /today
  if (pathname === "/") {
    return NextResponse.redirect(new URL("/today", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
