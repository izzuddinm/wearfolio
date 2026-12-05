import { ADMIN_COOKIE_NAME } from "@/lib/auth";
import { ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";

export const POST = withApiHandler(async (_request, { requestId }) => {
  const response = ok({ loggedOut: true }, "Logout completed successfully", requestId);
  response.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
});
