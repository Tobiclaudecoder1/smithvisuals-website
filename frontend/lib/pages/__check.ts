// ---------------------------------------------------------------------------
// Selbstcheck für Revisionen + geplante Veröffentlichung.
//
//   npx tsx lib/pages/__check.ts
//
// Prüft drei Dinge, die still kaputtgehen können:
//   a) Retention — pro Seite bleiben genau REVISION_KEEP Revisionen übrig,
//   b) ein Save ohne inhaltliche Änderung legt KEINE Revision an,
//   c) die Fälligkeits-Bedingung trifft publish_at in der Vergangenheit und
//      nicht in der Zukunft.
//
// (a)/(b) laufen gegen die Dev-DB auf einer temporären Seite, die am Ende
// wieder verschwindet; (c) läuft in einer Transaktion, die zurückgerollt
// wird — der Check veröffentlicht also nie echte Inhalte.
//
// Kein Test-Framework, ein Assert-Skript reicht.
// ---------------------------------------------------------------------------
import assert from "node:assert/strict";
import { loadProjectEnv } from "../../scripts/load-env";

loadProjectEnv();

const SLUG = "zz-check-revisions-tmp";

async function main() {
  const { db } = await import("../db/client");
  const { eq, and, sql } = await import("drizzle-orm");
  const { pages, pageRevisions } = await import("../db/schema/pages");
  const { blogPosts } = await import("../db/schema/blog");
  const { REVISION_KEEP, jsonEqual, updatePageProps, listRevisions } = await import("./revisions");
  const { duePagesWhere, duePostsWhere } = await import("./publish-schedule");

  // --- 0. jsonEqual: Key-Reihenfolge darf keine Revision auslösen ----------
  assert.ok(jsonEqual({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1 }));
  assert.ok(!jsonEqual({ a: 1 }, { a: 2 }));
  assert.ok(!jsonEqual({ a: [1, 2] }, { a: [2, 1] }));

  await db.delete(pages).where(eq(pages.slug, SLUG));
  const [page] = await db
    .insert(pages)
    .values({ slug: SLUG, title: "Check", pageType: "builder_page" })
    .returning({ id: pages.id });

  const countRevisions = async () => {
    const [row] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(pageRevisions)
      .where(eq(pageRevisions.pageId, page.id));
    return row.n;
  };

  try {
    // --- a) Retention --------------------------------------------------------
    const saves = REVISION_KEEP + 5;
    for (let i = 0; i < saves; i++) {
      const { error } = await updatePageProps(SLUG, null, () => ({ defaultProps: { n: i } }));
      assert.equal(error, null);
    }
    // Der erste Save snapshottet den leeren Ausgangsstand, danach je einen.
    assert.equal(
      await countRevisions(),
      REVISION_KEEP,
      `Retention greift nicht: nach ${saves} Saves müssen ${REVISION_KEEP} Revisionen übrig sein`,
    );

    // Die ältesten wurden gelöscht, nicht die neuesten.
    const listed = await listRevisions(page.id);
    assert.equal(listed.length, REVISION_KEEP);
    assert.deepEqual(
      (await db.select({ p: pageRevisions.defaultProps }).from(pageRevisions).where(eq(pageRevisions.pageId, page.id)).orderBy(pageRevisions.id).limit(1))[0].p,
      { n: saves - REVISION_KEEP - 1 },
      "die älteste verbliebene Revision ist die falsche",
    );

    // --- b) Keine Änderung → keine Revision ---------------------------------
    const before = await countRevisions();
    const { error } = await updatePageProps(SLUG, null, () => ({
      defaultProps: { n: saves - 1 },
    }));
    assert.equal(error, null);
    assert.equal(await countRevisions(), before, "unveränderter Save hat eine Revision angelegt");

    // Auch die andere Reihenfolge derselben Keys zählt nicht als Änderung.
    await updatePageProps(SLUG, null, () => ({ defaultProps: { n: saves - 1 } }));
    assert.equal(await countRevisions(), before);
  } finally {
    await db.delete(pages).where(eq(pages.slug, SLUG)); // Revisionen hängen per ON DELETE CASCADE dran
  }

  // --- c) Fälligkeit -------------------------------------------------------
  await db.transaction(async (tx) => {
    await tx.insert(pages).values([
      {
        slug: "zz-check-due-past",
        pageType: "builder_page",
        status: "draft",
        publishAt: sql`now() - interval '1 minute'`,
      },
      {
        slug: "zz-check-due-future",
        pageType: "builder_page",
        status: "draft",
        publishAt: sql`now() + interval '1 hour'`,
      },
      { slug: "zz-check-due-null", pageType: "builder_page", status: "draft" },
      {
        slug: "zz-check-due-published",
        pageType: "builder_page",
        status: "published",
        publishAt: sql`now() - interval '1 minute'`,
      },
    ]);

    const due = await tx
      .select({ slug: pages.slug })
      .from(pages)
      .where(and(duePagesWhere, sql`${pages.slug} like 'zz-check-due-%'`));
    assert.deepEqual(
      due.map((r) => r.slug),
      ["zz-check-due-past"],
      "Fälligkeit trifft die falschen Seiten",
    );

    await tx.insert(blogPosts).values([
      {
        title: "past",
        slug: "zz-check-due-post-past",
        status: "draft",
        publishAt: sql`now() - interval '1 minute'`,
      },
      {
        title: "future",
        slug: "zz-check-due-post-future",
        status: "draft",
        publishAt: sql`now() + interval '1 hour'`,
      },
    ]);
    const duePosts = await tx
      .select({ slug: blogPosts.slug })
      .from(blogPosts)
      .where(and(duePostsWhere, sql`${blogPosts.slug} like 'zz-check-due-post-%'`));
    assert.deepEqual(
      duePosts.map((r) => r.slug),
      ["zz-check-due-post-past"],
      "Fälligkeit trifft die falschen Blogposts",
    );

    // Nichts davon soll bleiben.
    throw new Error("__rollback__");
  }).catch((err: unknown) => {
    if (!(err instanceof Error) || err.message !== "__rollback__") throw err;
  });

  console.log("lib/pages: alle Checks bestanden ✓");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
