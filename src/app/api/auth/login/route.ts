import { ADMIN_COOKIE_NAME } from "@/lib/auth";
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
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
});
