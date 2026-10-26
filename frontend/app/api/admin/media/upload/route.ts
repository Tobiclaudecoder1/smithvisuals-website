import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import {
  buildStorageObjectPath,
  normalizeStoragePath,
  sanitizeFilename,
} from "@/lib/storage/media";
import {
  BUCKET_MAX_BYTES,
  FRONTEND_MEDIA_BUCKET,
  ObjectExistsError,
  uploadObject,
} from "@/lib/storage/object-store";

// Same ceiling uploadObject() enforces as a backstop — kept here so the user
// gets a 413 with a message instead of a generic 500 from the storage layer.
const MAX_FILE_SIZE_BYTES = BUCKET_MAX_BYTES[FRONTEND_MEDIA_BUCKET];


export async function POST(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: FormData;
  try {
    body = await request.formData();
  } catch (parseErr) {
    const msg = parseErr instanceof Error ? parseErr.message : "Unknown parse error";
    console.error("[MEDIA UPLOAD] formData() parse failed:", msg);
    return NextResponse.json({ error: `FormData parsing failed: ${msg}` }, { status: 400 });
  }

  const fileValue = body.get("file");
  if (!(fileValue instanceof File)) {
    console.error("[MEDIA UPLOAD] 'file' field missing or not a File. Keys:", [...body.keys()]);
    return NextResponse.json({ error: "Missing file." }, { status: 400 });
  }

  console.log(`[MEDIA UPLOAD] File: ${fileValue.name}, size: ${(fileValue.size / 1024 / 1024).toFixed(1)} MB, type: ${fileValue.type}`);

  if (fileValue.size > MAX_FILE_SIZE_BYTES) {
    return NextResponse.json(
      { error: `Datei überschreitet die maximale Größe von 50 MB.` },
      { status: 413 },
    );
  }

  const directory = normalizeStoragePath(String(body.get("directory") ?? ""));
  const customFilename = String(body.get("filename") ?? "").trim();
  const baseFilename = customFilename || fileValue.name || "upload";
  const filename = sanitizeFilename(baseFilename);
  const objectPath = buildStorageObjectPath(directory, filename);
  const bucket = FRONTEND_MEDIA_BUCKET;

  try {
    const { publicUrl } = await uploadObject(
      bucket,
      objectPath,
      fileValue,
      fileValue.type || undefined,
    );
    return NextResponse.json({ ok: true, bucket, path: objectPath, publicUrl });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json(
      { error: message },
      { status: err instanceof ObjectExistsError ? 409 : 500 },
    );
  }
}
