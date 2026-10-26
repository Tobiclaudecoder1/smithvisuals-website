import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";

/**
 * Dev-only cache buster for `unstable_cache` tags.
 *
 * Why: apply-scripts (e.g. apply-referenzen-props.ts) write directly to
 * Supabase, but Next dev keeps cached page props in memory until a tag is
 * revalidated. After running an apply-script, hit:
 *   curl -X POST 'http://localhost:3000/api/dev-revalidate?tag=builder:pages'
 *   curl -X POST 'http://localhost:3000/api/dev-revalidate?tag=builder:page:referenzen'
 *
 * Disabled in production builds — never relies on auth.
 */
export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ ok: false, error: "disabled in production" }, { status: 403 });
  }

  const tags = req.nextUrl.searchParams.getAll("tag");
  if (tags.length === 0) {
    return NextResponse.json({ ok: false, error: "missing ?tag=… (one or more)" }, { status: 400 });
  }

  for (const tag of tags) {
    revalidateTag(tag, "max");
  }

  return NextResponse.json({ ok: true, revalidated: tags });
}
