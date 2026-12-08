/**
 * Shrink a photo in the browser before upload: scales it to at most `maxSide` px and re-encodes as
 * JPEG. Vercel functions accept at most 4.5 MB per request and a media form can carry three photos,
 * so phone pictures (often 3-8 MB) must be reduced. Files already small enough are returned as-is.
 */
export async function compressImage(file: File, { maxSide = 1600, quality = 0.82, skipBelow = 600 * 1024 } = {}) {
  if (!file.type.startsWith("image/") || file.size <= skipBelow) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file; // undecodable: let server-side validation decide
  }
}
