export const FRONTEND_MEDIA_BUCKET =
  process.env.NEXT_PUBLIC_FRONTEND_MEDIA_BUCKET ??
  process.env.NEXT_PUBLIC_PAGEBUILDER_MEDIA_BUCKET ??
  "frontend";

// Legacy alias for older imports.
export const PAGEBUILDER_MEDIA_BUCKET = FRONTEND_MEDIA_BUCKET;
export const STORAGE_FOLDER_MARKER_FILENAME = ".folder";

/**
 * Public object URL. Lives here (not in object-store.ts) so client components
 * can build URLs without pulling the AWS SDK into the browser bundle.
 */
export function getPublicUrl(path: string, bucket = FRONTEND_MEDIA_BUCKET) {
  const endpoint = process.env.NEXT_PUBLIC_S3_PUBLIC_ENDPOINT;
  if (!endpoint) {
    throw new Error(
      "Missing object storage configuration. Set NEXT_PUBLIC_S3_PUBLIC_ENDPOINT.",
    );
  }
  const encoded = path.split("/").map(encodeURIComponent).join("/");
  return `${endpoint.replace(/\/+$/, "")}/${bucket}/${encoded}`;
}

export function normalizeStoragePath(input: string | null | undefined) {
  const raw = (input ?? "").trim().replace(/\\/g, "/");
  if (!raw) return "";

  return raw
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean)
    .join("/");
}

export function sanitizeFilename(input: string) {
  const trimmed = input.trim().toLowerCase();
  const replaced = trimmed.replace(/[^a-z0-9._-]+/g, "-");
  const collapsed = replaced.replace(/-+/g, "-").replace(/^[-.]+|[-.]+$/g, "");
  return collapsed || `file-${Date.now()}`;
}

export function sanitizeFolderName(input: string) {
  const trimmed = input.trim().toLowerCase();
  const replaced = trimmed.replace(/[^a-z0-9._-]+/g, "-");
  const collapsed = replaced.replace(/-+/g, "-").replace(/^[-.]+|[-.]+$/g, "");
  return collapsed;
}

export function buildStorageObjectPath(directory: string, filename: string) {
  const normalizedDirectory = normalizeStoragePath(directory);
  if (!normalizedDirectory) return filename;
  return `${normalizedDirectory}/${filename}`;
}

export function isImageLikePropKey(key: string) {
  return /(image|img|src|thumbnail|preview|icon|avatar|logo|banner|hero)/i.test(
    key,
  );
}

export function isStorageFolderMarker(name: string) {
  return name === STORAGE_FOLDER_MARKER_FILENAME;
}
