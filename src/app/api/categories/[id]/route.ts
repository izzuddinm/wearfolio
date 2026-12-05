import { revalidatePath } from "next/cache";
import { ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { requireSuperAdmin } from "@/modules/auth/auth.service";
import { categoryService } from "@/modules/categories/category.service";

export const PATCH = withApiHandler<{ id: string }>(async (request, { requestId, params }) => {
  await requireSuperAdmin();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const category = await categoryService.update(params.id, body);
  revalidatePath("/");
  return ok(category, "Category updated successfully", requestId);
});

export const DELETE = withApiHandler<{ id: string }>(async (_request, { requestId, params }) => {
  await requireSuperAdmin();
  const result = await categoryService.remove(params.id);
  revalidatePath("/");
  return ok(result, "Category deleted successfully", requestId);
});
