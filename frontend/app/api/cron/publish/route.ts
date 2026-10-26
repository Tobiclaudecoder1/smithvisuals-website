import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { publishDueContent } from "@/lib/pages/publish-schedule";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ---------------------------------------------------------------------------
// Cron-Endpunkt: veröffentlicht fällige Seiten/Blogposts.
//   curl -X POST -H "Authorization: Bearer $CRON_SECRET" https://…/api/cron/publish
//
// Öffentlich erreichbar und schreibend — die einzige Absicherung ist das
// Bearer-Token aus CRON_SECRET. Fail closed: ohne gesetzte Env-Var geht gar
// nichts, es gibt bewusst keinen Default.
// ---------------------------------------------------------------------------

function authorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;

  const header = req.headers.get("authorization") ?? "";
  if (!header.startsWith("Bearer ")) return false;

  const given = Buffer.from(header.slice("Bearer ".length));
  const expected = Buffer.from(secret);
  // timingSafeEqual wirft bei ungleicher Länge — Länge vorher vergleichen.
  return given.length === expected.length && timingSafeEqual(given, expected);
}

async function handle(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await publishDueContent();
    return NextResponse.json({
      publishedPages: result.pages.length,
      publishedPosts: result.posts.length,
    });
  } catch (err) {
    console.error("[cron/publish] failed:", err);
    return NextResponse.json({ error: "Publish run failed" }, { status: 500 });
  }
}

export const GET = handle;
export const POST = handle;
