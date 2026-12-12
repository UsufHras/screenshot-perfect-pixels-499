export const MAX_PUBLIC_ATTACHMENT_COUNT = 5;
export const MAX_PUBLIC_ATTACHMENT_BYTES = 20 * 1024 * 1024;
export const MAX_PUBLIC_ATTACHMENT_TOTAL_BYTES = 50 * 1024 * 1024;

const imageTypes = new Set([
  "image/avif",
  "image/gif",
  "image/heic",
  "image/heif",
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const consultationVideoTypes = new Set([
  "video/3gpp",
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-m4v",
]);

export type AttachmentDescriptor = { type: string; size: number };

export function validatePublicAttachments(kind: unknown, files: readonly AttachmentDescriptor[]) {
  if (kind !== "booking" && kind !== "consultation") return "invalid_kind";
  if (files.length > MAX_PUBLIC_ATTACHMENT_COUNT) return "too_many_files";
  if (files.some((file) => file.size <= 0 || file.size > MAX_PUBLIC_ATTACHMENT_BYTES)) return "invalid_file_size";
  if (files.reduce((total, file) => total + file.size, 0) > MAX_PUBLIC_ATTACHMENT_TOTAL_BYTES) return "too_many_bytes";
  if (files.some((file) => !imageTypes.has(file.type) && !(kind === "consultation" && consultationVideoTypes.has(file.type)))) {
    return "unsupported_file_type";
  }
  return null;
}

export function extensionForAttachmentType(type: string) {
  const extensions: Record<string, string> = {
    "image/avif": "avif",
    "image/gif": "gif",
    "image/heic": "heic",
    "image/heif": "heif",
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "video/3gpp": "3gp",
    "video/mp4": "mp4",
    "video/quicktime": "mov",
    "video/webm": "webm",
    "video/x-m4v": "m4v",
  };
  return extensions[type] ?? null;
}