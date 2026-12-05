import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth";
import { created, paginated } from "@/core/http/api-response";
import { parsePaginationParams, withApiHandler } from "@/core/http/route-handler";
import { requireSuperAdmin } from "@/modules/auth/auth.service";
import { productService } from "@/modules/products/product.service";

export const GET = withApiHandler(async (request, { requestId }) => {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q")?.trim() || undefined;
  const category = searchParams.get("category")?.trim() || undefined;
  const includeAll = searchParams.get("all") === "true";

  const session = includeAll ? await getAdminSession() : null;
  const { page, pageSize } = parsePaginationParams(searchParams, session ? 500 : 100);
  const { items, totalCount } = await productService.list({
    q,
    category,
    includeInactive: Boolean(session),
    page,
    pageSize,
  });

  return paginated(
    items,
    { page, pageSize, totalCount },
    "Products retrieved successfully",
    requestId
  );
});

export const POST = withApiHandler(async (request, { requestId }) => {
  await requireSuperAdmin();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const product = await productService.create(body);
  revalidatePath("/");
  return created(product, "Product created successfully", requestId);
});
