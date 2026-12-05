import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_SECONDS,
  signAdminSession,
  verifyAdminSession,
} from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin")) {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const session = token ? await verifyAdminSession(token) : null;

    if (pathname === "/admin/login") {
      // If redirected due to idle/replaced session, clear stale cookie and allow login page
      const reason = request.nextUrl.searchParams.get("reason");
      if (reason === "replaced" || reason === "idle") {
        const res = NextResponse.next();
        res.cookies.set(ADMIN_COOKIE_NAME, "", {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 0,
        });
        return res;
      }
      if (session) {
        return NextResponse.redirect(new URL("/admin", request.url));
      }
      return NextResponse.next();
    }

    if (!session) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      if (token) loginUrl.searchParams.set("reason", "idle");
      return NextResponse.redirect(loginUrl);
    }

    // Sliding 30-minute session: refresh token on active page navigation
    const freshToken = await signAdminSession(session);
    const response = NextResponse.next();
    response.cookies.set(ADMIN_COOKIE_NAME, freshToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: ADMIN_SESSION_TTL_SECONDS,
    });
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
