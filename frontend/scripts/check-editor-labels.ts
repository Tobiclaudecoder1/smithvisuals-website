/**
 * Selbst-Check für die Feld-Beschriftungen im Seiten-Editor.
 * Ausführen: npx tsx scripts/check-editor-labels.ts
 *
 * Hintergrund: `pages.default_props_schema` ist bei jeder geseedeten Seite `{}`.
 * Solange `resolvePageSchema()` nicht die handgeschriebenen Schemas aus
 * `lib/site/schemas/` liest, greift überall die Inferenz — und die kannte als
 * Beschriftung nur den rohen JSON-Key. Im Editor stand dann „lead" als Label
 * direkt neben dem Key-Badge „lead": jedes Feld doppelt und für niemanden
 * lesbar. Dieser Check schlägt an, wenn diese Verdrahtung wieder wegfällt.
 *
 * Kein Test-Framework — ein Assert-Skript reicht für zwei Funktionen.
 */
import assert from "node:assert/strict";

import { humanizeKey, inferPropsSchemaFromProps } from "../lib/page-builder/props-schema";
import { PAGE_SCHEMAS, resolvePageSchema } from "../lib/site/schemas";
import type { BuilderPropsSchema } from "../lib/page-builder/types";

// ---------------------------------------------------------------------------
// 1. humanizeKey — der Fallback für Seiten ohne handgeschriebenes Schema.
// ---------------------------------------------------------------------------
assert.equal(humanizeKey("lead"), "Lead");
assert.equal(humanizeKey("eyebrow"), "Eyebrow");
assert.equal(humanizeKey("statYearsActive"), "Stat Years Active");
assert.equal(humanizeKey("statOneLabel"), "Stat One Label");
assert.equal(humanizeKey("title_line1"), "Title Line1");
assert.equal(humanizeKey("portrait-src"), "Portrait Src");
assert.equal(humanizeKey(""), "");

// Kein abgeleitetes Label ist jemals identisch mit seinem Key — sonst stünde im
// Editor wieder dasselbe Wort zweimal nebeneinander.
for (const key of ["lead", "eyebrow", "statYearsActive", "titleLine1", "portraitAlt"]) {
  const [entry] = Object.values(inferPropsSchemaFromProps({ [key]: "x" }));
  assert.notEqual(entry.label, key, `Inferenz gab den rohen Key als Label zurück: ${key}`);
}

// ---------------------------------------------------------------------------
// 2. resolvePageSchema — Code schlägt DB-Spalte.
// ---------------------------------------------------------------------------

// Eine geseedete Seite hat `{}` in der Spalte. Trotzdem muss das
// handgeschriebene Schema herauskommen, nicht ein leeres Objekt.
const home = resolvePageSchema("home", {});
assert.ok(Object.keys(home).length > 0, "home fiel auf ein leeres Schema zurück");
assert.equal(home.heroSplit?.label, "Kopfbereich");

const hero = home.heroSplit;
assert.ok(hero && hero.type === "group", "heroSplit ist keine Gruppe mehr");
if (hero.type === "group") {
  assert.equal(hero.schema.lead?.label, "Einleitungstext");
  assert.equal(hero.schema.eyebrow?.label, "Über-Zeile");
}

// Seiten ohne Eintrag in der Registry fallen auf die DB-Spalte zurück.
const fromDb = resolvePageSchema("kein-handschema", {
  headline: { type: "text", label: "Schlagzeile" },
});
assert.equal(fromDb.headline?.label, "Schlagzeile");

// Und ohne beides bleibt es leer — der Aufrufer inferiert dann selbst.
assert.deepEqual(resolvePageSchema("kein-handschema", {}), {});

// ---------------------------------------------------------------------------
// 3. Jedes handgeschriebene Schema trägt echte Beschriftungen, keine Keys.
// ---------------------------------------------------------------------------
function assertLabelled(schema: BuilderPropsSchema, path: string) {
  for (const [key, entry] of Object.entries(schema)) {
    assert.ok(entry.label, `${path}.${key} hat gar kein Label`);
    // Exakte Gleichheit heißt: der rohe JSON-Key wurde als Label durchgereicht.
    // Ein echtes deutsches Wort, das zufällig so heißt wie sein Key
    // („schwerpunkte" → „Schwerpunkte"), ist dagegen in Ordnung — den doppelten
    // Key-Badge blendet der Editor in dem Fall aus.
    assert.notEqual(
      entry.label,
      key,
      `${path}.${key} reicht seinen rohen Key als Label durch`,
    );
    if (entry.type === "group") assertLabelled(entry.schema, `${path}.${key}`);
    if (entry.type === "repeater") assertLabelled(entry.itemSchema, `${path}.${key}[]`);
  }
}

for (const [slug, schema] of Object.entries(PAGE_SCHEMAS)) {
  assertLabelled(resolvePageSchema(slug, {}), slug);
  assert.ok(Object.keys(schema).length > 0, `${slug} hat ein leeres Schema`);
}

console.log(
  `OK — humanizeKey, resolvePageSchema und ${Object.keys(PAGE_SCHEMAS).length} ` +
    `handgeschriebene Seiten-Schemas liefern lesbare Beschriftungen.`,
);
