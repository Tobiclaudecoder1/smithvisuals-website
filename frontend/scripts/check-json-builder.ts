/**
 * Selbst-Check für den JSON-Builder der Prop-Editoren.
 * Ausführen: npx tsx scripts/check-json-builder.ts
 *
 * Hintergrund: `rowsToJsonValue` ist die einzige Stelle, an der aus den Zeilen
 * des Builders wieder JSON wird. Zwei Eigenarten hingen daran als Bugs:
 *   1. Zeilen mit leerem Key fallen im Objekt-Modus raus — die Ausgabe ist dann
 *      identisch zur vorherigen. Ein bool-Flag für "das war mein eigenes Echo"
 *      wurde deshalb nie konsumiert und hat den nächsten externen Wechsel
 *      verschluckt. Jetzt wird der zuletzt gesendete String verglichen.
 *   2. Der Container-Umschalter hat die Zeilen weggeworfen statt sie zu
 *      übernehmen — ein Fehlklick löschte den kompletten Feldinhalt.
 *
 * Kein Test-Framework — ein Assert-Skript reicht für eine Funktion.
 */
import assert from "node:assert/strict";

import { rowsToJsonValue } from "../components/admin/props/json-object-builder";

type Row = Parameters<typeof rowsToJsonValue>[0][number];

function row(partial: Partial<Row>): Row {
  return { id: partial.key ?? "id", key: "", type: "text", valueText: "", valueBool: false, ...partial };
}

const filled = [row({ key: "a", valueText: "1" }), row({ key: "b", valueText: "2" })];

// ── Leerer Key erzeugt exakt dieselbe Ausgabe ──────────────────────────────
const before = JSON.stringify(rowsToJsonValue(filled, "object"));
const after = JSON.stringify(rowsToJsonValue([...filled, row({ id: "neu" })], "object"));
assert.equal(before, after, "neue Zeile mit leerem Key ändert die JSON-Ausgabe nicht");

// ── Container-Wechsel behält die Werte ─────────────────────────────────────
assert.deepEqual(rowsToJsonValue(filled, "array"), ["1", "2"], "Objekt → Array behält die Werte");
assert.deepEqual(
  rowsToJsonValue([row({ key: "0", valueText: "x" })], "object"),
  { "0": "x" },
  "Array → Objekt behält die Werte unter dem Index-Key",
);

// ── Typen ─────────────────────────────────────────────────────────────────
assert.deepEqual(
  rowsToJsonValue(
    [
      row({ key: "n", type: "number", valueText: "-5" }),
      row({ key: "b", type: "boolean", valueBool: true }),
      row({ key: "z", type: "null" }),
      row({ key: "o", type: "object", valueText: '{"k":1}' }),
      row({ key: "arr", type: "array", valueText: "[1,2]" }),
    ],
    "object",
  ),
  { n: -5, b: true, z: null, o: { k: 1 }, arr: [1, 2] },
  "jeder Zeilentyp landet unverändert im JSON",
);

// ── Fehlerfälle werden gemeldet, nicht still verschluckt ───────────────────
assert.throws(
  () => rowsToJsonValue([row({ key: "a", valueText: "1" }), row({ id: "2", key: "a" })], "object"),
  /doppelt/,
  "doppelter Key",
);
assert.throws(
  () => rowsToJsonValue([row({ key: "n", type: "number", valueText: " " })], "object"),
  /Zahl/,
  "leere Zahl",
);
assert.throws(
  () => rowsToJsonValue([row({ key: "o", type: "object", valueText: "[1]" })], "object"),
  /JSON-Objekt/,
  "Array in einem Objekt-Feld",
);

console.log("✓ check:json-builder — alle Assertions grün");
