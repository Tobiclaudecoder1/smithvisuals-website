import { sanitizeFilename } from "@/lib/storage/media";

export const CONTACT_ATTACHMENT_BUCKET =
  process.env.NEXT_PUBLIC_CONTACT_FORM_UPLOAD_BUCKET ?? "form";
export const MAX_ATTACHMENT_BYTES = 12 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/svg+xml",
  "application/pdf",
  "text/plain",
  "text/csv",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "application/zip",
  "application/x-zip-compressed",
]);

function toDateSegment() {
  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function sanitizeTicketId(input: string) {
  const normalized = input.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "");
  return normalized || "unknown-ticket";
}

export function isAllowedAttachmentMimeType(mimeType: string) {
  const normalized = mimeType.trim().toLowerCase();
  if (!normalized) return false;
  if (normalized.startsWith("image/")) return true;
  return ALLOWED_MIME_TYPES.has(normalized);
}

export function createThreadAttachmentPath(requestId: string, originalName: string) {
  const safeTicketId = sanitizeTicketId(requestId);
  const filename = sanitizeFilename(originalName || "attachment");
  const random = Math.random().toString(36).slice(2, 10);

  return `thread/${safeTicketId}/${toDateSegment()}/${Date.now()}-${random}-${filename}`;
}
