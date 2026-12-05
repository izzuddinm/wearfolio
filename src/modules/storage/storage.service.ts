import crypto from "crypto";
import { BusinessError, ValidationError } from "@/core/errors/app-error";

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/svg+xml": "svg",
  "image/avif": "avif",
};

function getStorageConfig() {
  const supabaseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
  const bucket = process.env.SUPABASE_STORAGE_BUCKET?.trim() || "wearfolio-assets";

  if (!supabaseUrl || !secretKey) {
    throw new BusinessError(
      "UPLOAD_FAILED",
      "Konfigurasi Supabase Storage (SUPABASE_URL / SUPABASE_SECRET_KEY) belum diatur.",
      500
    );
  }

  return { supabaseUrl, secretKey, bucket };
}

let bucketChecked = false;

async function ensurePublicBucket(supabaseUrl: string, secretKey: string, bucket: string) {
  if (bucketChecked) return;

  const checkRes = await fetch(`${supabaseUrl}/storage/v1/bucket/${bucket}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      apikey: secretKey,
    },
  });

  if (checkRes.ok) {
    bucketChecked = true;
    return;
  }

  const createRes = await fetch(`${supabaseUrl}/storage/v1/bucket`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      apikey: secretKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      id: bucket,
      name: bucket,
      public: true,
      file_size_limit: MAX_BYTES,
      allowed_mime_types: Object.keys(ALLOWED_MIME_EXT),
    }),
  });

  if (!createRes.ok && createRes.status !== 409) {
    const errText = await createRes.text().catch(() => "");
    throw new BusinessError(
      "UPLOAD_FAILED",
      `Gagal menyiapkan bucket Supabase Storage (${createRes.status}): ${errText}`,
      502
    );
  }

  bucketChecked = true;
}

export const storageService = {
  async uploadImage(file: unknown) {
    if (!file || !(file instanceof File)) {
      throw new ValidationError([{ field: "file", message: "must not be empty" }]);
    }

    const ext = ALLOWED_MIME_EXT[file.type];
    if (!ext) {
      throw new BusinessError(
        "INVALID_FILE_TYPE",
        "Format gambar harus JPG, PNG, WEBP, AVIF, atau SVG.",
        422
      );
    }

    if (file.size > MAX_BYTES) {
      throw new BusinessError("FILE_TOO_LARGE", "Ukuran gambar maksimal 5 MB.", 422);
    }

    const { supabaseUrl, secretKey, bucket } = getStorageConfig();
    await ensurePublicBucket(supabaseUrl, secretKey, bucket);

    const now = new Date();
    const folder = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const filename = `${crypto.randomUUID().replace(/-/g, "")}.${ext}`;
    const objectPath = `uploads/${folder}/${filename}`;

    const arrayBuffer = await file.arrayBuffer();

    const uploadRes = await fetch(
      `${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secretKey}`,
          apikey: secretKey,
          "Content-Type": file.type,
          "cache-control": "public, max-age=31536000, immutable",
          "x-upsert": "true",
        },
        body: Buffer.from(arrayBuffer),
      }
    );

    if (!uploadRes.ok) {
      const errText = await uploadRes.text().catch(() => "");
      throw new BusinessError(
        "UPLOAD_FAILED",
        `Gagal mengunggah gambar ke Supabase Storage (${uploadRes.status}): ${errText}`,
        502
      );
    }

    const publicUrl = `${supabaseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;
    return {
      url: publicUrl,
      bucket,
      path: objectPath,
      mimeType: file.type,
      size: file.size,
    };
  },
};
