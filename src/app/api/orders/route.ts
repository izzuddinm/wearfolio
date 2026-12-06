import { created, paginated } from "@/core/http/api-response";
import { parsePaginationParams, withApiHandler } from "@/core/http/route-handler";
import { requireSuperAdmin } from "@/modules/auth/auth.service";
import { orderService } from "@/modules/orders/order.service";

export const GET = withApiHandler(async (request, { requestId }) => {
  await requireSuperAdmin();
  const { searchParams } = new URL(request.url);
  const { page, pageSize } = parsePaginationParams(searchParams, 100);
  const q = searchParams.get("q") || undefined;
  const status = searchParams.get("status") || undefined;
  const rawStock = searchParams.get("stock");
  const stock =
    rawStock === "DEDUCTED" || rawStock === "PENDING" ? rawStock : "ALL";
  const from = searchParams.get("from") || undefined;
  const to = searchParams.get("to") || undefined;

  const { items, totalCount } = await orderService.list(page, pageSize, {
    q,
    status,
    stock,
    from,
    to,
  });
  return paginated(
    items,
    { page, pageSize, totalCount },
    "Orders retrieved successfully",
    requestId
  );
});

export const POST = withApiHandler(async (request, { requestId }) => {
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const order = await orderService.checkout(body);
  return created(order, "Order created successfully", requestId);
});
