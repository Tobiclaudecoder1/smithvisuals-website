/**
 * Selbst-Check für das Umsortieren im Page-Builder-Editor.
 * Ausführen: npx tsx scripts/check-editor-reorder.ts
 *
 * Hintergrund: Drag&Drop im Outline-Panel meldet einen Ziel-Index, der sich auf
 * die Liste *vor* dem Herausnehmen bezieht. `reorder()` und
 * `moveComponentInSections()` entfernen aber erst und fügen dann ein — ohne die
 * Index-Korrektur landet ein Element beim Ziehen nach unten eine Position zu
 * weit oben. Genau diese Off-by-one ist hier festgenagelt.
 *
 * Kein Test-Framework — ein Assert-Skript reicht für zwei Funktionen.
 */
import assert from "node:assert/strict";

import {
  moveComponentInSections,
  reorder,
  type LocalComponent,
  type LocalSection,
} from "../components/pagebuilder/editor/editor-utils";

// ---------------------------------------------------------------------------
// reorder
// ---------------------------------------------------------------------------

assert.deepEqual(reorder(["a", "b", "c"], 0, 2), ["b", "c", "a"], "nach hinten schieben");
assert.deepEqual(reorder(["a", "b", "c"], 2, 0), ["c", "a", "b"], "nach vorne schieben");
assert.deepEqual(reorder(["a", "b", "c"], 0, 99), ["b", "c", "a"], "Ziel-Index wird geklemmt");

const untouched = ["a", "b", "c"];
assert.equal(reorder(untouched, 1, 1), untouched, "No-op behält die Referenz");
assert.equal(reorder(untouched, 5, 0), untouched, "ungültige Quelle ist ein No-op");

// ---------------------------------------------------------------------------
// moveComponentInSections
// ---------------------------------------------------------------------------

function component(localId: string): LocalComponent {
  return { localId, componentKey: localId } as LocalComponent;
}

function section(localId: string, componentIds: string[]): LocalSection {
  return { localId, components: componentIds.map(component) } as LocalSection;
}

const ids = (sections: LocalSection[]) =>
  sections.map((s) => `${s.localId}:${s.components.map((c) => c.localId).join(",")}`);

const base = [section("s1", ["a", "b", "c"]), section("s2", ["x"])];

assert.deepEqual(
  ids(moveComponentInSections(base, "s1", "a", "s1", 2)),
  ["s1:b,c,a", "s2:x"],
  "innerhalb der Section ans Ende",
);

assert.deepEqual(
  ids(moveComponentInSections(base, "s1", "c", "s1", 0)),
  ["s1:c,a,b", "s2:x"],
  "innerhalb der Section an den Anfang",
);

assert.deepEqual(
  ids(moveComponentInSections(base, "s1", "b", "s2", 0)),
  ["s1:a,c", "s2:b,x"],
  "in eine andere Section, vorne einfügen",
);

assert.deepEqual(
  ids(moveComponentInSections(base, "s1", "b", "s2", 99)),
  ["s1:a,c", "s2:x,b"],
  "in eine andere Section, Index wird geklemmt",
);

assert.equal(
  moveComponentInSections(base, "s1", "a", "s1", 0),
  base,
  "No-op behält die Referenz",
);
assert.equal(
  moveComponentInSections(base, "s1", "nicht-da", "s2", 0),
  base,
  "unbekannte Komponente ist ein No-op",
);
assert.equal(
  moveComponentInSections(base, "s1", "a", "gibt-es-nicht", 0),
  base,
  "unbekannte Ziel-Section ist ein No-op",
);

// Quelle darf nicht mutiert werden — der Editor hält den State immutable.
assert.deepEqual(ids(base), ["s1:a,b,c", "s2:x"], "Eingabe bleibt unverändert");

console.log("✓ check:editor-reorder — alle Assertions grün");
