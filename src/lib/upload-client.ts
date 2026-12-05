import { apiRequest } from "./api-client";
import { compressImageFile } from "./image-compress";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadCompressedImage(file: File): Promise<string> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error(`File "${file.name}" melebihi batas maksimal 5 MB.`);
  }
  const compressed = await compressImageFile(file);
  const formData = new FormData();
  formData.append("file", compressed);
  const res = await apiRequest<{ url: string }>("/api/upload", {
    method: "POST",
    body: formData,
  });
  if (!res.data?.url) {
    throw new Error("URL gambar tidak diterima dari server.");
  }
  return res.data.url;
}
