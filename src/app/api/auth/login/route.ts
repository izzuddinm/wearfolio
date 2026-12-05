import { ADMIN_COOKIE_NAME, ADMIN_SESSION_TTL_SECONDS } from "@/lib/auth";
import { ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { loginSuperAdmin } from "@/modules/auth/auth.service";

export const POST = withApiHandler(async (request, { requestId }) => {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const { token, user } = await loginSuperAdmin(body);

  const response = ok(user, "Login completed successfully", requestId);
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  });

  return response;
});
