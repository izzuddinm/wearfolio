import { revalidatePath } from "next/cache";
import { ok } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { requireSuperAdmin } from "@/modules/auth/auth.service";
import { settingsService } from "@/modules/settings/settings.service";

export const GET = withApiHandler(async (_request, { requestId }) => {
  const settings = await settingsService.get();
  return ok(settings, "Store settings retrieved successfully", requestId);
});

export const PATCH = withApiHandler(async (request, { requestId }) => {
  await requireSuperAdmin();
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const settings = await settingsService.update(body);
  revalidatePath("/");
  revalidatePath("/about");
  return ok(settings, "Store settings updated successfully", requestId);
});
