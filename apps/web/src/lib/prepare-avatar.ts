import { MAX_FILE_BYTES } from "@/lib/validation/files";

// Keep the multipart request below serverless request limits. Large avatars
// are resized locally before sending; the server still validates the bytes.
export async function prepareAvatar(file: File): Promise<File> {
  if (file.size > MAX_FILE_BYTES) throw new Error("fileSize");
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) throw new Error("fileType");
  if (file.size <= 4 * 1024 * 1024) return file;
  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, 1024 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("fileType");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/webp", 0.9));
    if (!blob || blob.size > 4 * 1024 * 1024) throw new Error("fileSize");
    return new File([blob], "avatar.webp", { type: blob.type });
  } finally { bitmap.close(); }
}
