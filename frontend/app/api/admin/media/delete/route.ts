import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { FRONTEND_MEDIA_BUCKET, removeObjects } from "@/lib/storage/object-store";


export async function POST(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { paths?: unknown };
  try {
    body = (await request.json()) as { paths?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  if (!Array.isArray(body.paths) || body.paths.length === 0) {
    return NextResponse.json({ error: "paths must be a non-empty array." }, { status: 400 });
  }

  const paths = body.paths.filter((p): p is string => typeof p === "string" && p.trim() !== "");
  if (paths.length === 0) {
    return NextResponse.json({ error: "No valid paths provided." }, { status: 400 });
  }

  try {
    await removeObjects(FRONTEND_MEDIA_BUCKET, paths);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Delete failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, deleted: paths.length });
}
