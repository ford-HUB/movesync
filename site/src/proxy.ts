import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

import { PUBLIC_AUTH_ROUTES, ROUTES } from "@/config/routes";

const isAuthRoute = (pathname: string) =>
  PUBLIC_AUTH_ROUTES.some((route) => pathname === route || pathname.startsWith(`${route}/`));

export default clerkMiddleware(async (auth, request) => {
  const { pathname, search } = request.nextUrl;
  const { userId } = await auth();

  if (isAuthRoute(pathname)) {
    if (userId && pathname === ROUTES.signIn) {
      return NextResponse.redirect(new URL(ROUTES.dashboard, request.url));
    }
    return NextResponse.next();
  }

  if (!userId) {
    const signIn = new URL(ROUTES.signIn, request.url);
    const target = `${pathname}${search}`;
    if (target !== "/") signIn.searchParams.set("redirect_url", target);
    return NextResponse.redirect(signIn);
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
