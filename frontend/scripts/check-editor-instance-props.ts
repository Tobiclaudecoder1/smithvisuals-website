/**
 * Selbst-Check für Instanz-Props im Page-Builder-Editor.
 * Ausführen: npx tsx scripts/check-editor-instance-props.ts
 *
 * Hintergrund: Eine Komponenten-Instanz trägt zwei Prop-Objekte. `props` ist der
 * aufgelöste Stand (`default_props` der Komponente + `instance_props` der
 * Instanz) und treibt Vorschau und Inspector; `instanceProps` ist der rohe
 * Override und genau das, was gespeichert wird. Wer beim Editieren nur `props`
 * fortschreibt, speichert am Ende den kompletten Merge als Override — jedes Feld
 * gilt dann als explizit gesetzt und spätere Änderungen an `default_props`
 * erreichen bestehende Instanzen nie mehr. `withProp()` hält beides synchron.
 *
 * Kein Test-Framework — ein Assert-Skript reicht für eine Funktion.
 */
import assert from "node:assert/strict";

import { withProp, type LocalComponent } from "../components/pagebuilder/editor/editor-utils";

/** Instanz wie sie aus der DB kommt: ein Override, zwei geerbte Defaults. */
const loaded = {
  localId: "c1",
  componentKey: "hero_1",
  props: { title: "Default-Titel", text: "Default-Text", cta: "Override" },
  instanceProps: { cta: "Override" },
} as unknown as LocalComponent;

const edited = withProp(loaded, "title", "Neuer Titel");

assert.deepEqual(
  edited.instanceProps,
  { cta: "Override", title: "Neuer Titel" },
  "nur der bisherige Override und das editierte Feld sind Instanz-Props",
);
assert.deepEqual(
  edited.props,
  { title: "Neuer Titel", text: "Default-Text", cta: "Override" },
  "props bleiben der vollständige, aufgelöste Stand",
);
assert.ok(
  !("text" in (edited.instanceProps ?? {})),
  "unberührte Felder bleiben Default — sonst erreicht default_props die Instanz nie mehr",
);

// Die Invariante, die den gespeicherten Stand mit der Anzeige verbindet:
// jeder Override existiert in props und hat dort denselben Wert.
// (`props` per Record lesen — die deepEqual-Assertion oben verengt den Typ auf
// das Literal, damit wäre der Index-Zugriff ein TS-Fehler.)
const resolved: Record<string, unknown> = edited.props;
for (const [key, value] of Object.entries(edited.instanceProps ?? {})) {
  assert.deepEqual(resolved[key], value, `props.${key} deckt den Override`);
}

assert.deepEqual(loaded.instanceProps, { cta: "Override" }, "Eingabe wird nicht mutiert");
assert.deepEqual(loaded.props.title, "Default-Titel", "Eingabe wird nicht mutiert");

assert.equal(
  withProp(edited, "title", "X").instanceProps?.title,
  "X",
  "zweite Änderung überschreibt denselben Key",
);

// Altdaten ohne instanceProps dürfen nicht durchfallen.
const legacy = { localId: "c2", props: { a: 1 } } as unknown as LocalComponent;
assert.deepEqual(withProp(legacy, "a", 2).instanceProps, { a: 2 }, "fehlendes instanceProps wird angelegt");

console.log("✓ check:editor-instance-props — alle Assertions grün");
