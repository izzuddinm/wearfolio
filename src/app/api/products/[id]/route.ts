import { revalidatePath } from "next/cache";
import { ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { requireSuperAdmin } from "@/modules/auth/auth.service";
import { productService } from "@/modules/products/product.service";

export const GET = withApiHandler<{ id: string }>(async (_request, { requestId, params }) => {
  const product = await productService.getByIdOrSlug(params.id);
  const res = ok(product, "Product retrieved successfully", requestId);
  res.headers.set("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  return res;
});

export const PATCH = withApiHandler<{ id: string }>(async (request, { requestId, params }) => {
  await requireSuperAdmin();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const product = await productService.update(params.id, body);
  revalidatePath("/");
  revalidatePath("/products/[slug]", "page");
  return ok(product, "Product updated successfully", requestId);
});

export const DELETE = withApiHandler<{ id: string }>(async (_request, { requestId, params }) => {
  await requireSuperAdmin();
  const result = await productService.remove(params.id);
  revalidatePath("/");
  revalidatePath("/products/[slug]", "page");
  return ok(result, "Product deleted successfully", requestId);
});
