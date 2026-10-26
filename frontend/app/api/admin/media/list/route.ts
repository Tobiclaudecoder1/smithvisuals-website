import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { isStorageFolderMarker, normalizeStoragePath } from "@/lib/storage/media";
import { FRONTEND_MEDIA_BUCKET, listObjects } from "@/lib/storage/object-store";

type StorageListEntry = {
  name: string;
  type: "folder" | "file";
  path: string;
  size: number | null;
  updatedAt: string | null;
};


function parentDirectory(pathname: string) {
  const normalized = normalizeStoragePath(pathname);
  if (!normalized) return "";
  const parts = normalized.split("/");
  parts.pop();
  return parts.join("/");
}

export async function GET(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const path = normalizeStoragePath(url.searchParams.get("path"));
  const offset = Math.max(0, parseInt(url.searchParams.get("offset") ?? "0", 10) || 0);
  const limit = Math.min(200, Math.max(1, parseInt(url.searchParams.get("limit") ?? "50", 10) || 50));
  const bucket = FRONTEND_MEDIA_BUCKET;

  let items;
  try {
    // Fetch limit+1 to detect if there are more items
    items = await listObjects(bucket, path, { limit: limit + 1, offset });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not list objects.";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const allItems = items.filter((item) => !isStorageFolderMarker(item.name));
  const hasMore = allItems.length > limit;
  const pageItems = hasMore ? allItems.slice(0, limit) : allItems;

  const entries: StorageListEntry[] = pageItems.map((item) => ({
    ...item,
    path: path ? `${path}/${item.name}` : item.name,
  }));

  return NextResponse.json({
    ok: true,
    bucket,
    path,
    parentPath: parentDirectory(path),
    entries,
    nextOffset: hasMore ? offset + limit : null,
    total: entries.length,
  });
}
