// ---------------------------------------------------------------------------
// Selbstcheck für die Volltextsuche.
//
//   npx tsx lib/search/__check.ts
//
// Läuft gegen die echte Dev-Datenbank (nur lesend) und prüft das, was an
// searchSite() kaputtgehen kann:
//   1. eine normale Query läuft fehlerfrei durch,
//   2. Sonderzeichen-Eingabe wirft keine Exception (websearch_to_tsquery,
//      nicht to_tsquery),
//   3. leere / zu kurze Query gibt [] zurück,
//   4. limit ist auf 50 gedeckelt,
//   5. kein Ergebnis zeigt auf einen unveröffentlichten Inhalt.
// ---------------------------------------------------------------------------
import assert from "node:assert";
import { loadProjectEnv } from "../../scripts/load-env";

loadProjectEnv();

async function main() {
  const { searchSite } = await import("./repository");
  const { db } = await import("../db/client");
  const { sql } = await import("drizzle-orm");

  /* 1 — normale Query. */
  const hits = await searchSite("template blog");
  assert.ok(Array.isArray(hits), "searchSite muss ein Array liefern");
  for (const hit of hits) {
    assert.ok(hit.url.startsWith("/"), `URL muss relativ sein: ${hit.url}`);
    assert.ok(!hit.snippet.includes("<b>"), `Snippet darf kein Markup tragen: ${hit.snippet}`);
    assert.ok(Number.isFinite(hit.rank), "rank muss eine Zahl sein");
  }
  console.log(`ok normale Query: ${hits.length} Treffer`);

  /* 2 — Sonderzeichen dürfen nicht knallen. */
  for (const evil of ['foo -bar "baz', "a & b | c ! d", "'; drop table pages; --", "!!!", '""']) {
    const res = await searchSite(evil);
    assert.ok(Array.isArray(res), `Sonderzeichen-Query warf kein Array: ${evil}`);
  }
  console.log("ok Sonderzeichen-Eingaben laufen fehlerfrei durch");

  /* 3 — leer / zu kurz: kein DB-Roundtrip, leeres Ergebnis. */
  for (const empty of ["", "   ", "a"]) {
    assert.deepStrictEqual(await searchSite(empty), [], `"${empty}" muss [] liefern`);
  }
  console.log("ok leere/zu kurze Query liefert []");

  /* 4 — limit gedeckelt. */
  assert.ok((await searchSite("e", { limit: 999 })).length <= 50, "limit muss <= 50 sein");
  assert.ok((await searchSite("template", { limit: 999 })).length <= 50, "limit muss <= 50 sein");
  console.log("ok limit auf 50 gedeckelt");

  /* 5 — die Autorisierungsgrenze: ein Entwurf darf nie auftauchen.
     Legt echte Entwurfszeilen mit einem eindeutigen Token an und räumt sie
     wieder ab — searchSite() läuft auf einer anderen Pool-Verbindung, eine
     zurückgerollte Transaktion wäre für sie unsichtbar. */
  const token = "zzqqxxsuchtoken";
  try {
    await db.execute(sql`
      INSERT INTO pages (slug, title, status, page_type, default_props)
      VALUES ('search-check-draft', ${token}, 'draft', 'landing_page', ${`{"t":"${token}"}`}::jsonb)
    `);
    await db.execute(sql`
      INSERT INTO blog_posts (slug, title, status, content)
      VALUES ('search-check-draft', ${token}, 'draft', ${token})
    `);

    const draftHits = await searchSite(token, { limit: 50 });
    assert.deepStrictEqual(draftHits, [], `Entwurf in den Ergebnissen: ${JSON.stringify(draftHits)}`);

    // Gegenprobe: veröffentlicht wird derselbe Inhalt gefunden — der Check
    // oben ist also nicht bloß deshalb leer, weil das Token nie indiziert war.
    await db.execute(sql`UPDATE blog_posts SET status = 'published' WHERE slug = 'search-check-draft'`);
    const liveHits = await searchSite(token, { limit: 50 });
    assert.strictEqual(liveHits.length, 1, "veröffentlichter Beitrag muss gefunden werden");
    assert.strictEqual(liveHits[0].url, "/blog/search-check-draft");
  } finally {
    await db.execute(sql`DELETE FROM pages WHERE slug = 'search-check-draft'`);
    await db.execute(sql`DELETE FROM blog_posts WHERE slug = 'search-check-draft'`);
  }
  console.log("ok Entwürfe bleiben unsichtbar, Veröffentlichtes wird gefunden");

  console.log("\nlib/search: alle Checks grün");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
