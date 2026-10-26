import { NextResponse } from "next/server";
import { normalizeContactFormKey } from "@/lib/contact/utils";
import { sanitizeFilename } from "@/lib/storage/media";
import { ObjectExistsError, uploadObject } from "@/lib/storage/object-store";
import { getContactFormByKey } from "@/lib/contact/repository";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import { resolveSiteUrlOrNull } from "@/lib/site-url";

const CONTACT_FORM_UPLOAD_BUCKET =
  process.env.NEXT_PUBLIC_CONTACT_FORM_UPLOAD_BUCKET ?? "form";
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const UPLOAD_ROUTE = "public/contact/upload";

/**
 * Host der eigenen Seite — pro Request bestimmt, nicht als Modul-Konstante.
 * Ein geteiltes Image kennt seine Domain erst zur Laufzeit.
 */
async function siteHost(): Promise<string | null> {
  const raw = (await resolveSiteUrlOrNull()) ?? "";
  try {
    return raw ? new URL(raw).host : null;
  } catch {
    return null;
  }
}

function normalizeFieldKey(input: string) {
  return input.trim().toLowerCase().replace(/\s+/g, "_");
}

function toDateSegment() {
  const now = new Date();
  const year = String(now.getUTCFullYear());
  const month = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function createUploadPath(formKey: string, fieldKey: string, originalName: string) {
  const safeFormKey = normalizeContactFormKey(formKey || "general") || "general";
  const safeFieldKey = normalizeFieldKey(fieldKey || "image") || "image";
  const filename = sanitizeFilename(originalName || "upload");
  const random = Math.random().toString(36).slice(2, 10);
  return `${safeFormKey}/${toDateSegment()}/${safeFieldKey}-${Date.now()}-${random}-${filename}`;
}

/**
 * Verify the actual file bytes match a real image format, so a client cannot
 * smuggle a non-image past the (trivially spoofable) declared MIME type.
 * Returns the sniffed content type, or null if the bytes are not a known image.
 */
function sniffImageType(bytes: Uint8Array): string | null {
  // JPEG: FF D8 FF
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  // GIF: "GIF87a" / "GIF89a"
  if (
    bytes.length >= 6 &&
    bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) && bytes[5] === 0x61
  ) {
    return "image/gif";
  }
  // WEBP: "RIFF"...."WEBP"
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

export async function POST(request: Request) {
  // Same-origin only: this endpoint writes to storage with the service role, so
  // reject explicit cross-site callers (an absent Origin — e.g. server-to-server
  // — is allowed; browsers always send it on cross-origin POSTs).
  const expectedHost = await siteHost();
  if (expectedHost) {
    const origin = request.headers.get("origin");
    if (origin) {
      try {
        if (new URL(origin).host !== expectedHost) {
          return NextResponse.json({ error: "Forbidden." }, { status: 403 });
        }
      } catch {
        return NextResponse.json({ error: "Forbidden." }, { status: 403 });
      }
    }
  }

  // Rate limit: 15 uploads / 10 min per IP, block 30 min — caps the storage-DoS
  // surface the service-role write otherwise exposes. Goes through the shared
  // guard so the global budget applies too: keying on the caller's IP alone is
  // useless here, because an anonymous attacker rotates X-Forwarded-For and
  // mints a fresh bucket per request (proven: 45 forged IPs → 45 × 8 MB stored).
  const limited = await rateLimitGuard({
    route: UPLOAD_ROUTE,
    maxAttempts: 15,
    windowSeconds: 600,
    blockDurationSeconds: 1800,
    headers: request.headers,
    message: "Zu viele Uploads",
    // The default global budget (maxAttempts × 20) is tuned for small writes.
    // Here each attempt can be an 8 MB file, so 300 would mean ~2.4 GB into
    // object storage before anything slows down. 60 caps a rotating attacker
    // at ~480 MB per window while leaving normal form use untouched.
    globalMaxAttempts: 60,
  });
  if (limited) return limited;

  let body: FormData;
  try {
    body = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const fileValue = body.get("file");
  if (!(fileValue instanceof File)) {
    return NextResponse.json({ error: "Missing file." }, { status: 400 });
  }

  if (!fileValue.type || !fileValue.type.startsWith("image/")) {
    return NextResponse.json({ error: "Only image uploads are allowed." }, { status: 400 });
  }

  if (fileValue.size <= 0) {
    return NextResponse.json({ error: "File is empty." }, { status: 400 });
  }

  if (fileValue.size > MAX_UPLOAD_BYTES) {
    return NextResponse.json(
      { error: "Image is too large. Max size is 8 MB." },
      { status: 413 },
    );
  }

  const formKey = String(body.get("formKey") ?? "");
  const fieldKey = String(body.get("fieldKey") ?? "");

  // Bind the upload to a real, active contact form and an actual image field on
  // it — uploads can't target arbitrary buckets/paths from a scripted client.
  const normalizedFormKey = normalizeContactFormKey(formKey || "general") || "general";
  const form = await getContactFormByKey(normalizedFormKey, true);
  if (!form) {
    return NextResponse.json({ error: "Unknown contact form." }, { status: 400 });
  }
  const isImageField = form.fields.some(
    (field) => field.key === fieldKey && field.type === "image",
  );
  if (!isImageField) {
    return NextResponse.json({ error: "Field does not accept image uploads." }, { status: 400 });
  }

  // Magic-byte check: the declared MIME is client-controlled, so verify the
  // real bytes before trusting them.
  const head = new Uint8Array(await fileValue.slice(0, 12).arrayBuffer());
  const sniffedType = sniffImageType(head);
  if (!sniffedType) {
    return NextResponse.json(
      { error: "File is not a valid image." },
      { status: 400 },
    );
  }

  const objectPath = createUploadPath(normalizedFormKey, fieldKey, fileValue.name);

  let publicUrl: string;
  try {
    // Use the sniffed type, not the client-declared one.
    ({ publicUrl } = await uploadObject(
      CONTACT_FORM_UPLOAD_BUCKET,
      objectPath,
      fileValue,
      sniffedType,
    ));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json(
      { error: message },
      { status: err instanceof ObjectExistsError ? 409 : 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    bucket: CONTACT_FORM_UPLOAD_BUCKET,
    path: objectPath,
    publicUrl,
  });
}
