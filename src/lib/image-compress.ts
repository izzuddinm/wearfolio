/**
 * Compresses raster images in the browser to WebP (max 1200px, quality 0.82)
 * before uploading to Supabase Storage — shrinks 2-4 MB photos to ~80-150 KB.
 */
export async function compressImageFile(
  file: File,
  maxDimension = 1200,
  quality = 0.82
): Promise<File> {
  // Keep SVG or already tiny images (< 120 KB) untouched
  if (file.type === "image/svg+xml" || file.size < 120 * 1024) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    let { width, height } = bitmap;

    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", quality)
    );

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  }
}

/** Strips all non-digit characters for account inputs */
export function digitsOnly(value: string, maxLen = 20): string {
  return value.replace(/\D/g, "").slice(0, maxLen);
}

/** Allows optional leading '+' followed by digits (supports 08..., 628..., +628...) */
export function sanitizePhoneInput(value: string, maxLen = 16): string {
  const trimmed = value.trim();
  const hasPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  return (hasPlus ? `+${digits}` : digits).slice(0, maxLen);
}
