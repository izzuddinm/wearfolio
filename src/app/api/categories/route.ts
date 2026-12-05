import { revalidatePath } from "next/cache";
import { created, ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { requireSuperAdmin } from "@/modules/auth/auth.service";
import { categoryService } from "@/modules/categories/category.service";

export const GET = withApiHandler(async (_request, { requestId }) => {
  const categories = await categoryService.list();
  return ok(categories, "Categories retrieved successfully", requestId);
});

export const POST = withApiHandler(async (request, { requestId }) => {
  await requireSuperAdmin();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const category = await categoryService.create(body);
  revalidatePath("/");
  return created(category, "Category created successfully", requestId);
});
