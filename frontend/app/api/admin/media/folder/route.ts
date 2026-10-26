import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import {
  buildStorageObjectPath,
  normalizeStoragePath,
  sanitizeFolderName,
  STORAGE_FOLDER_MARKER_FILENAME,
} from "@/lib/storage/media";
import {
  FRONTEND_MEDIA_BUCKET,
  ObjectExistsError,
  uploadObject,
} from "@/lib/storage/object-store";

type CreateFolderBody = {
  path?: string;
  name?: string;
};


export async function POST(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: CreateFolderBody;
  try {
    body = (await request.json()) as CreateFolderBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const basePath = normalizeStoragePath(body.path);
  const folderName = sanitizeFolderName(String(body.name ?? ""));
  if (!folderName) {
    return NextResponse.json({ error: "Folder name is required." }, { status: 400 });
  }

  const markerPath = buildStorageObjectPath(
    buildStorageObjectPath(basePath, folderName),
    STORAGE_FOLDER_MARKER_FILENAME,
  );

  const bucket = FRONTEND_MEDIA_BUCKET;

  try {
    await uploadObject(bucket, markerPath, "folder", "text/plain");
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not create folder.";
    return NextResponse.json(
      { error: message },
      { status: err instanceof ObjectExistsError ? 409 : 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    bucket,
    path: buildStorageObjectPath(basePath, folderName),
  });
}
