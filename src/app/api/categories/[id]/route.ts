import { revalidatePath } from "next/cache";
import { BusinessError } from "@/core/errors/app-error";
import { ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { FEATURES } from "@/lib/features";
import { requireSuperAdmin } from "@/modules/auth/auth.service";
import { categoryService } from "@/modules/categories/category.service";

export const PATCH = withApiHandler<{ id: string }>(async (request, { requestId, params }) => {
  await requireSuperAdmin();
  if (!FEATURES.categories) {
    throw new BusinessError(
      "FEATURE_DISABLED",
      "Fitur manajemen kategori tidak aktif pada paket ini.",
      403
    );
  }
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const category = await categoryService.update(params.id, body);
  revalidatePath("/");
  return ok(category, "Category updated successfully", requestId);
});

export const DELETE = withApiHandler<{ id: string }>(async (_request, { requestId, params }) => {
  await requireSuperAdmin();
  if (!FEATURES.categories) {
    throw new BusinessError(
      "FEATURE_DISABLED",
      "Fitur manajemen kategori tidak aktif pada paket ini.",
      403
    );
  }
  const result = await categoryService.remove(params.id);
  revalidatePath("/");
  return ok(result, "Category deleted successfully", requestId);
});
