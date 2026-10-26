import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { pages } from "@/lib/db/schema/pages";
import { revalidateBuilderRoutes } from "@/lib/page-builder/cache";
import { PageDocumentConflictError, saveBuilderPageToDatabase } from "@/lib/page-builder/api/save-page";
import { isReservedSlug, normalizeBuilderSlug } from "@/lib/page-builder/reserved-slugs";
import type { SavePagePayload } from "@/lib/page-builder/types";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const normalizedSlug = normalizeBuilderSlug(slug);

  if (!normalizedSlug || normalizedSlug.includes(".")) {
    return NextResponse.json({ error: "Invalid slug." }, { status: 400 });
  }

  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // AUTHZ: was `createAdminClient()` (service role, RLS bypassed). The gate is
  // the requireAdminApiAuth() above — unchanged by this port.
  try {
    await db.delete(pages).where(eq(pages.slug, normalizedSlug));
  } catch (error) {
    console.error("[PageBuilder] Failed to delete page", normalizedSlug, error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to delete page." },
      { status: 500 },
    );
  }

  revalidateBuilderRoutes(normalizedSlug);
  return NextResponse.json({ ok: true });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const normalizedSlug = normalizeBuilderSlug(slug);

  if (
    !normalizedSlug ||
    normalizedSlug.includes(".") ||
    isReservedSlug(normalizedSlug)
  ) {
    return NextResponse.json(
      { error: `Slug "${normalizedSlug}" ist reserviert oder ungültig.` },
      { status: 400 },
    );
  }

  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: SavePagePayload;
  try {
    payload = (await request.json()) as SavePagePayload;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  try {
    const result = await saveBuilderPageToDatabase(normalizedSlug, payload);
    revalidateBuilderRoutes(result.slug);

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof PageDocumentConflictError) {
      return NextResponse.json(
        { error: error.message, currentRevision: error.currentRevision },
        { status: 409 },
      );
    }
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to save page.",
      },
      { status: 500 },
    );
  }
}
