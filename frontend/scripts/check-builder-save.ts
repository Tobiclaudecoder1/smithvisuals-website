// ---------------------------------------------------------------------------
// Selbst-Check für die Schreibgrenze des Page-Builder-Saves.
//
//   npx tsx scripts/check-builder-save.ts
//
// Zwei Wege, auf denen dieser Save schon Daten verloren hat:
//
//   1. Slug-Kollision: `pages.slug` ist unique, der Upsert traf früher jede
//      Zeile mit demselben Slug — auch eine Code-Seite (landing_page). Die
//      wurde dann zur builder_page umgeschrieben und Schritt 3 löschte ihre
//      Builder-Extra-Sections.
//   2. Komponente ohne Zeile in `components`: `component_id` blieb NULL, der
//      Lesepfad joint aber INNER auf `components` — die Instanz war beim
//      nächsten Laden spurlos weg.
//
// Läuft gegen die Dev-DB, legt nur den Wegwerf-Slug unten an und räumt ihn in
// `finally` wieder ab.
//
// Kein Test-Framework — Asserts gegen die echte DB, weil genau das
// Zusammenspiel aus ON CONFLICT und DELETE hier die Logik ist.
// ---------------------------------------------------------------------------
import assert from "node:assert/strict";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

const SLUG = "zz-check-builder-save";

async function main() {
  const { db } = await import("../lib/db/client");
  const { eq } = await import("drizzle-orm");
  const { pageDocuments, pages, pageSections } = await import("../lib/db/schema/pages");
  const { saveBuilderPageToDatabase, PageDocumentConflictError } = await import("../lib/page-builder/api/save-page");
  const { getPageForEditorBySlug } = await import("../lib/page-builder/get-page-for-editor");
  const { getBuilderRegistryKeys } = await import("../components/pagebuilder/shared/component-registry");

  await db.delete(pages).where(eq(pages.slug, SLUG));

  const knownKey = getBuilderRegistryKeys()[0];
  assert.ok(knownKey, "Komponenten-Registry ist leer");

  try {
    // ── 1. Code-Seite mit demselben Slug bleibt unangetastet ────────────────
    const [codePage] = await db
      .insert(pages)
      .values({
        title: "Check",
        slug: SLUG,
        status: "published",
        pageType: "landing_page",
        css: "body{}",
      })
      .returning({ id: pages.id });

    await db.insert(pageSections).values({
      pageId: codePage.id,
      stableId: crypto.randomUUID(),
      name: "Extra",
      sortOrder: 0,
    });

    assert.equal(
      await getPageForEditorBySlug(SLUG),
      null,
      "Editor liefert eine leere Hülle für einen Slug, der einer Code-Seite gehört",
    );

    await assert.rejects(
      () => saveBuilderPageToDatabase(SLUG, { title: "Check", sections: [] }),
      /keine Builder-Seite/,
      "Save überschreibt eine Nicht-Builder-Seite",
    );

    const [afterHijack] = await db
      .select({ id: pages.id, pageType: pages.pageType, status: pages.status, css: pages.css })
      .from(pages)
      .where(eq(pages.slug, SLUG));
    assert.deepEqual(
      { pageType: afterHijack.pageType, status: afterHijack.status, css: afterHijack.css },
      { pageType: "landing_page", status: "published", css: "body{}" },
      "Code-Seite wurde vom Builder-Save verändert",
    );
    const survivors = await db
      .select({ id: pageSections.id })
      .from(pageSections)
      .where(eq(pageSections.pageId, codePage.id));
    assert.equal(survivors.length, 1, "Sections der Code-Seite wurden gelöscht");

    await db.delete(pages).where(eq(pages.slug, SLUG));

    // ── 2. Unbekannter Komponenten-Key bricht den Save ab ───────────────────
    await assert.rejects(
      () =>
        saveBuilderPageToDatabase(SLUG, {
          title: "Check",
          sections: [
            {
              name: "S1",
              components: [
                { componentKey: "zz-gibt-es-nicht", componentId: null, props: {} },
              ],
            },
          ],
        }),
      /Unbekannte Komponenten/,
      "Instanz ohne components-Zeile wird mit component_id NULL gespeichert",
    );
    assert.equal(
      (await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, SLUG))).length,
      0,
      "fehlgeschlagener Save hat die Seite trotzdem angelegt (Transaktion?)",
    );

    // ── 3. Ein Save schreibt ein Dokument; alte Revisionen kollidieren ─────
    const sectionStableId = crypto.randomUUID();
    const componentStableId = crypto.randomUUID();
    const payload = {
      title: "Check",
      status: "draft" as const,
      sections: [
        {
          stableId: sectionStableId,
          name: "S1",
          components: [
            {
              stableId: componentStableId,
              componentKey: knownKey,
              componentId: null,
              instanceProps: { title: "override" },
            },
          ],
        },
      ],
    };

    const firstSave = await saveBuilderPageToDatabase(SLUG, payload);
    assert.equal(firstSave.revision, 1);
    const [pageRow] = await db
      .select({ id: pages.id, pageType: pages.pageType })
      .from(pages)
      .where(eq(pages.slug, SLUG));
    assert.equal(pageRow.pageType, "builder_page");

    const [document] = await db.select({ revision: pageDocuments.revision, draft: pageDocuments.draftDocument })
      .from(pageDocuments).where(eq(pageDocuments.pageId, pageRow.id));
    assert.equal(document.revision, 1);
    assert.equal((document.draft as typeof payload & { sections: typeof payload.sections }).sections[0].components[0].instanceProps.title, "override");

    const secondSave = await saveBuilderPageToDatabase(SLUG, { ...payload, expectedRevision: 1 });
    assert.equal(secondSave.revision, 2);
    await assert.rejects(
      () => saveBuilderPageToDatabase(SLUG, { ...payload, expectedRevision: 1 }),
      (error: unknown) => error instanceof PageDocumentConflictError && error.currentRevision === 2,
      "veraltete Revision überschreibt den neueren Stand",
    );
  } finally {
    await db.delete(pages).where(eq(pages.slug, SLUG));
  }

  console.log("✓ check:builder-save — alle Assertions grün");
  process.exit(0);
}

void main();
