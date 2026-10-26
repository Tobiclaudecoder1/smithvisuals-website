/**
 * Deckungs-Check: jeder Prop, den eine Code-Komponente als Default mitbringt,
 * braucht einen Eintrag im handgeschriebenen Schema.
 * Ausführen: npx tsx scripts/check-schema-coverage.ts
 *
 * Hintergrund: Schema und Defaults lagen früher an verschiedenen Orten —
 * `defaultProps` im Code-Registry, `props_schema` in der DB. `sync:builder-components`
 * hat die Defaults bedingungslos aus dem Code überschrieben, das DB-Schema aber
 * geschützt. Ergebnis waren 15 Prop-Werte in 3 Komponenten, für die es keinen
 * Schema-Eintrag gab: im Page Builder unsichtbar, und neue Repeater-Einträge
 * (die baut der Editor NUR aus dem Schema) kamen ohne diese Felder auf die
 * Welt. Kein Fehler, keine Warnung, nur fehlende Inhalte.
 *
 * Seit beide im Code liegen, ist die Lücke prüfbar — und das ist der einzige
 * Teil des Umbaus, der Drift dauerhaft verhindert statt sie einmal aufzuräumen.
 *
 * Kein Test-Framework, ein Assert-Skript wie check-editor-labels.ts.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { flatGroupChildKeys } from "../lib/page-builder/props-schema";
import { COMPONENT_SCHEMAS, PAGE_SCHEMAS, resolveComponentSchema } from "../lib/site/schemas";
import { getBuilderRegistryEntries } from "../components/pagebuilder/shared/component-registry";
import type { BuilderPropsSchema, PropSchemaEntry } from "../lib/page-builder/types";

// ---------------------------------------------------------------------------
// 1. resolveComponentSchema — Code schlägt DB-Spalte, Spiegelbild von
//    resolvePageSchema. Fällt diese Verdrahtung weg, gewinnt wieder die DB.
// ---------------------------------------------------------------------------
const anyKey = Object.keys(COMPONENT_SCHEMAS)[0];
assert.ok(anyKey, "COMPONENT_SCHEMAS ist leer");
assert.deepEqual(
  resolveComponentSchema(anyKey, { geraten: { type: "text", label: "Aus der DB" } }),
  resolveComponentSchema(anyKey, {}),
  `${anyKey}: die DB-Spalte hat das Code-Schema verdrängt`,
);

// Komponenten ohne Code-Schema (im Admin gebaute HTML-Komponenten) fallen auf
// die DB zurück, und ohne beides auf die Inferenz.
assert.equal(
  resolveComponentSchema("nur-in-der-db", { headline: { type: "text", label: "Schlagzeile" } })
    .headline?.label,
  "Schlagzeile",
);
assert.equal(resolveComponentSchema("gar-nichts", {}, { lead: "x" }).lead?.label, "Lead");

// ---------------------------------------------------------------------------
// 2. Deckung: jeder Default-Key hat einen Schema-Eintrag.
// ---------------------------------------------------------------------------

/**
 * Schema einer Ebene mit aufgelösten `flat`-Gruppen: deren Unterfelder gehören
 * auf DIESE Ebene, nicht unter den Gruppen-Key. Ohne das melden die 14 flachen
 * Gruppen im Repo lauter Falsch-Positive.
 */
function effectiveSchema(schema: BuilderPropsSchema): Map<string, PropSchemaEntry> {
  const out = new Map<string, PropSchemaEntry>();
  const claimed = flatGroupChildKeys(schema);
  for (const [key, entry] of Object.entries(schema)) {
    if (entry.type === "group" && entry.flat) {
      for (const [childKey, child] of effectiveSchema(entry.schema)) out.set(childKey, child);
      continue;
    }
    out.set(key, entry);
  }
  // Ein Kind einer flachen Gruppe darf nicht zusätzlich als eigenes Feld
  // dastehen — das wären zwei Eingaben auf denselben Prop.
  for (const key of claimed) {
    const own = schema[key];
    if (own && !(own.type === "group" && own.flat)) {
      problems.push(`${current}: "${key}" steht top-level UND in einer flachen Gruppe`);
    }
  }
  return out;
}

const problems: string[] = [];
let current = "";

// ---------------------------------------------------------------------------
// 3. Jede Seite mit Code-Schema braucht eine `pages`-Zeile.
//    `/admin/seiten` listet nur DB-Zeilen: ohne Zeile ist ein noch so gut
//    beschriftetes Schema unerreichbar. Genau so lag TERMINE_SCHEMA (99 Zeilen)
//    monatelang tot herum, und check-editor-labels meldete es als „funktioniert",
//    weil es das Schema ohne DB prüft.
//    Grept den Seed statt die DB zu öffnen — deckt die frische
//    Installation ab, nicht eine im Betrieb gelöschte Zeile.
// ---------------------------------------------------------------------------
const seed = readFileSync(new URL("../lib/db/seed.sql", import.meta.url), "utf-8");
for (const slug of Object.keys(PAGE_SCHEMAS)) {
  assert.ok(
    seed.includes(`'${slug}'`),
    `lib/site/schemas/${slug}.ts hat ein Schema, aber lib/db/seed.sql legt keine ` +
      `pages-Zeile "${slug}" an — /admin/seiten zeigt die Seite nie an.`,
  );
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function checkLevel(schema: BuilderPropsSchema, props: Record<string, unknown>, path: string) {
  const effective = effectiveSchema(schema);

  for (const [key, value] of Object.entries(props)) {
    const entry = effective.get(key);
    if (!entry) {
      problems.push(`${path}.${key} — Wert ohne Schema-Eintrag`);
      continue;
    }

    if (entry.type === "group" && isPlainObject(value)) {
      checkLevel(entry.schema, value, `${path}.${key}`);
      continue;
    }

    if (entry.type === "repeater" && Array.isArray(value)) {
      // Über ALLE Zeilen, nicht nur die erste: der Editor baut neue Einträge
      // ausschliesslich aus dem itemSchema, also muss es jeden Key kennen, den
      // irgendeine Default-Zeile mitbringt.
      const merged: Record<string, unknown> = {};
      for (const row of value) if (isPlainObject(row)) Object.assign(merged, row);
      checkLevel(entry.itemSchema, merged, `${path}.${key}[]`);
    }
  }
}

const entries = getBuilderRegistryEntries();
let withSchema = 0;

for (const entry of entries) {
  current = entry.key;
  const schema = COMPONENT_SCHEMAS[entry.key];
  if (!schema) {
    problems.push(
      `${entry.key} — kein Eintrag in lib/site/schemas/components.ts ` +
        `(propless? dann {} eintragen, damit es eine bewusste Entscheidung ist)`,
    );
    continue;
  }
  withSchema += 1;
  checkLevel(resolveComponentSchema(entry.key, {}), entry.defaultProps, entry.key);
}

// ---------------------------------------------------------------------------
// 4. Dasselbe für die geseedeten `default_props`.
//    20 Registry-Einträge haben `defaultProps: {}` und bekommen ihre Demo-Werte
//    erst aus lib/db/seed.sql — genau dort saßen die 15 Drift-Keys aus dem
//    Vorfall (cv_timeline_1.items[].period & Co.). Ohne diesen Block prüft der
//    Guard bei diesen 20 Komponenten gegen ein leeres Objekt und ist immer grün.
// ---------------------------------------------------------------------------

/** SQL-String-Literale einer Zeile ('' ist ein escaptes Hochkomma). */
function sqlLiterals(line: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < line.length) {
    if (line[i] !== "'") {
      i += 1;
      continue;
    }
    let j = i + 1;
    while (j < line.length) {
      if (line[j] === "'") {
        if (line[j + 1] === "'") {
          j += 2;
          continue;
        }
        break;
      }
      j += 1;
    }
    out.push(line.slice(i + 1, j).replace(/''/g, "'"));
    i = j + 1;
  }
  return out;
}

let seedRows = 0;
for (const line of seed.split("\n")) {
  if (!line.startsWith("INSERT INTO public.components (")) continue;
  const literals = sqlLiterals(line);
  // Spaltenfolge: …, key, is_active, default_props, render_mode, …
  // `path` kann NULL sein, die Indizes verschieben sich also — deshalb von
  // `render_mode` aus rückwärts zählen statt von vorn.
  const modeAt = literals.findIndex((v, idx) => idx > 3 && (v === "registry" || v === "html"));
  if (modeAt < 2) continue;
  const key = literals[modeAt - 2];
  current = key;
  seedRows += 1;
  checkLevel(resolveComponentSchema(key, {}), JSON.parse(literals[modeAt - 1]), `seed:${key}`);
}

// Schemas ohne Komponente sind Karteileichen — der Sync schreibt sie nie.
for (const key of Object.keys(COMPONENT_SCHEMAS)) {
  if (!entries.some((e) => e.key === key)) {
    problems.push(`${key} — Schema ohne Registry-Eintrag`);
  }
}

assert.deepEqual(
  problems,
  [],
  `Schema-Deckung verletzt:\n  ${problems.join("\n  ")}\n\n` +
    `Fix: den fehlenden Key in lib/site/schemas/components.ts ergänzen ` +
    `(Regeln: lib/site/schemas/types.ts).`,
);

console.log(
  `OK — ${withSchema}/${entries.length} Code-Komponenten haben ein Schema, ` +
    `jeder Default-Key ist darin beschrieben (inkl. ${seedRows} Seed-Zeilen).`,
);
