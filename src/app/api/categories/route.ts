import { revalidatePath } from "next/cache";
import { BusinessError } from "@/core/errors/app-error";
import { created, ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { FEATURES } from "@/lib/features";
import { requireSuperAdmin } from "@/modules/auth/auth.service";
import { categoryService } from "@/modules/categories/category.service";

export const GET = withApiHandler(async (_request, { requestId }) => {
  if (!FEATURES.categories) {
    return ok([], "Categories disabled", requestId);
  }
  const categories = await categoryService.list();
  return ok(categories, "Categories retrieved successfully", requestId);
});

export const POST = withApiHandler(async (request, { requestId }) => {
  await requireSuperAdmin();
  if (!FEATURES.categories) {
    throw new BusinessError(
      "FEATURE_DISABLED",
      "Fitur manajemen kategori tidak aktif pada paket ini.",
      403
    );
  }
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const category = await categoryService.create(body);
  revalidatePath("/");
  return created(category, "Category created successfully", requestId);
});
