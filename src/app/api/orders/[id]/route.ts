import { revalidatePath } from "next/cache";
import { ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { requireSuperAdmin } from "@/modules/auth/auth.service";
import { orderService } from "@/modules/orders/order.service";

export const PATCH = withApiHandler<{ id: string }>(async (request, { requestId, params }) => {
  await requireSuperAdmin();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const result = await orderService.updateByAdmin(params.id, body);
  revalidatePath("/");
  revalidatePath("/products/[slug]", "page");
  return ok(result, "Order updated successfully", requestId);
});
