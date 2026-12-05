import { created } from "@/core/http/api-response";
import { withApiHandler } from "@/core/http/route-handler";
import { requireSuperAdmin } from "@/modules/auth/auth.service";
import { storageService } from "@/modules/storage/storage.service";

export const POST = withApiHandler(async (request, { requestId }) => {
  await requireSuperAdmin();
  const formData = await request.formData();
  const result = await storageService.uploadImage(formData.get("file"));
  return created(result, "Image uploaded to Supabase Storage successfully", requestId);
});
