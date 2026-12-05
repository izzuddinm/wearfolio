import {
  ADMIN_COOKIE_NAME,
  ADMIN_SESSION_TTL_SECONDS,
  signAdminSession,
} from "@/lib/auth";
import { ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { requireSuperAdmin } from "@/modules/auth/auth.service";

export const POST = withApiHandler(async (_request, { requestId }) => {
  const session = await requireSuperAdmin();
  const freshToken = await signAdminSession(session);

  const response = ok({ refreshed: true, expiresInSeconds: ADMIN_SESSION_TTL_SECONDS }, "Session refreshed", requestId);
  response.cookies.set(ADMIN_COOKIE_NAME, freshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_SESSION_TTL_SECONDS,
  });

  return response;
});
