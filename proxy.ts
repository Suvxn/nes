import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { AUTH_COOKIES } from "@/lib/config";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/portal")) {
    const hasAccess = Boolean(request.cookies.get(AUTH_COOKIES.accessToken)?.value);
    const hasRefresh = Boolean(request.cookies.get(AUTH_COOKIES.refreshToken)?.value);

    if (!hasAccess && !hasRefresh) {
      const redirectUrl = new URL("/?auth=required&next=/portal", request.url);
      return NextResponse.redirect(redirectUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/portal/:path*"],
};
