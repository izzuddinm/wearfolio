import { ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { orderService } from "@/modules/orders/order.service";

export const GET = withApiHandler(async (request, { requestId }) => {
  const { searchParams } = new URL(request.url);
  const result = await orderService.trackByCode(searchParams.get("code"));
  return ok(result, "Order tracking retrieved successfully", requestId);
});
