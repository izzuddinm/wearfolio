import { ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { requireSuperAdmin } from "@/modules/auth/auth.service";
import { orderService } from "@/modules/orders/order.service";

export const GET = withApiHandler(async (request, { requestId }) => {
  await requireSuperAdmin();
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from") || undefined;
  const to = searchParams.get("to") || undefined;

  const stats = await orderService.overviewStats(from, to);
  return ok(stats, "Admin overview stats retrieved successfully", requestId);
});
