/**
 * Selbst-Check für die Schema-Normalisierung des Prop-Editors.
 * Ausführen: npx tsx scripts/check-props-schema-roundtrip.ts
 *
 * Hintergrund: `normalizePropsSchema` ist die einzige Stelle, durch die ein aus
 * der DB gelesenes Schema läuft, bevor der Editor es sieht. Alles, was sie
 * verschluckt, existiert für den Editor nicht — ohne Fehler, ohne Hinweis.
 * Genau so ist `flat` verlorengegangen: der Page Builder hielt eine flache
 * Gruppe für verschachtelt und schrieb `props[gruppe][feld]`, Props, die die
 * Komponente nie liest. Stiller Datenverlust.
 *
 * Deshalb hier: jedes Feld, an dem der Editor hängt, muss den Roundtrip
 * überleben — je Typ und auch verschachtelt. Dazu die Auflösung der flachen
 * Gruppen (`flatGroupChildKeys`), an der die Dedupe im Renderer hängt.
 *
 * Was hier NICHT steht, weil TypeScript es besser prüft: dass jeder
 * `BuilderPropType` im Renderer einen Zweig hat. `FieldControl` in
 * components/admin/props/prop-fields.tsx schließt mit `const exhaustive: never
 * = definition` ab — ein Typ ohne Zweig ist ein Compile-Fehler.
 *
 * Kein Test-Framework — ein Assert-Skript reicht.
 */
import assert from "node:assert/strict";

import { flatGroupChildKeys, normalizePropsSchema } from "../lib/page-builder/props-schema";
import { BUILDER_PROP_TYPES } from "../lib/page-builder/types";

// ── Jeder deklarierte Typ überlebt die Normalisierung ──────────────────────
// Ein Typ, der hier rausfällt, verschwindet im Editor kommentarlos.
const oneOfEach = Object.fromEntries(
  BUILDER_PROP_TYPES.map((type, index) => [
    `f_${type}`,
    { type, label: `Feld ${type}`, order: (index + 1) * 10, options: [], schema: {}, itemSchema: {} },
  ]),
);
const survived = normalizePropsSchema(oneOfEach);
for (const type of BUILDER_PROP_TYPES) {
  assert.equal(survived[`f_${type}`]?.type, type, `Typ "${type}" überlebt normalizePropsSchema`);
  assert.equal(survived[`f_${type}`]?.label, `Feld ${type}`, `Label von "${type}" überlebt`);
  assert.ok(typeof survived[`f_${type}`]?.order === "number", `order von "${type}" überlebt`);
}
assert.equal(
  Object.keys(survived).length,
  BUILDER_PROP_TYPES.length,
  "kein Typ fällt beim Normalisieren raus",
);

// ── Die Marker, an denen die Speicher-Semantik hängt ───────────────────────
const markers = normalizePropsSchema({
  gruppe: {
    type: "group",
    label: "Kopfbereich",
    flat: true,
    order: 10,
    advanced: true,
    schema: {
      titel: { type: "text", label: "Titel", required: true, order: 5 },
      tief: {
        type: "group",
        label: "Noch tiefer",
        flat: true,
        schema: { innen: { type: "text", label: "Innen" } },
      },
    },
  },
  liste: {
    type: "repeater",
    label: "Liste",
    itemTitleKey: "frage",
    itemSchema: { frage: { type: "text", label: "Frage" } },
  },
  auswahl: {
    type: "select",
    label: "Auswahl",
    options: [{ value: "a", label: "A" }],
  },
});

const gruppe = markers.gruppe;
assert.ok(gruppe && gruppe.type === "group", "Gruppe bleibt eine Gruppe");
assert.equal(gruppe.flat, true, "flat überlebt — sonst schreibt der Editor verschachtelt");
assert.equal(gruppe.advanced, true, "advanced überlebt");
assert.equal(gruppe.order, 10, "order überlebt");
assert.equal(gruppe.schema.titel?.required, true, "required überlebt in der Gruppe");
assert.equal(gruppe.schema.titel?.order, 5, "order überlebt in der Gruppe");

const tief = gruppe.schema.tief;
assert.ok(tief && tief.type === "group", "verschachtelte Gruppe bleibt eine Gruppe");
assert.equal(tief.flat, true, "flat überlebt auch auf Ebene 2 — dort schrieb der Editor früher falsch");

const liste = markers.liste;
assert.ok(liste && liste.type === "repeater", "Repeater bleibt ein Repeater");
assert.equal(liste.itemTitleKey, "frage", "itemTitleKey überlebt");
assert.equal(liste.itemSchema.frage?.label, "Frage", "itemSchema überlebt mitsamt Labels");

const auswahl = markers.auswahl;
assert.ok(auswahl && auswahl.type === "select", "Select bleibt ein Select");
assert.deepEqual(auswahl.options, [{ value: "a", label: "A" }], "options überleben");

// ── defaultValue überlebt für JEDEN Typ ────────────────────────────────────
// image_list/text_list/link/group/repeater haben ihn früher verloren: aus der
// DB gelesene Schemas hatten für diese Typen nie einen Default, der Editor
// zeigte ein leeres Feld, wo das Schema einen Wert vorgibt.
const defaults = normalizePropsSchema({
  a_text: { type: "text", defaultValue: "hallo" },
  a_number: { type: "number", defaultValue: 42 },
  a_boolean: { type: "boolean", defaultValue: true },
  a_color: { type: "color", defaultValue: "#ff0000" },
  a_select: { type: "select", options: [{ value: "x", label: "X" }], defaultValue: "x" },
  a_text_list: { type: "text_list", defaultValue: ["eins", "zwei"] },
  a_image_list: { type: "image_list", defaultValue: ["/a.jpg"] },
  a_link: { type: "link", defaultValue: { href: "/impressum", label: "Impressum", newTab: true } },
  a_group: { type: "group", schema: {}, defaultValue: { k: 1 } },
  a_repeater: { type: "repeater", itemSchema: {}, defaultValue: [{ k: 1 }] },
});
assert.equal(defaults.a_text?.defaultValue, "hallo", "defaultValue text");
assert.equal(defaults.a_number?.defaultValue, 42, "defaultValue number");
assert.equal(defaults.a_boolean?.defaultValue, true, "defaultValue boolean");
assert.equal(defaults.a_color?.defaultValue, "#ff0000", "defaultValue color");
assert.equal(defaults.a_select?.defaultValue, "x", "defaultValue select");
assert.deepEqual(defaults.a_text_list?.defaultValue, ["eins", "zwei"], "defaultValue text_list");
assert.deepEqual(defaults.a_image_list?.defaultValue, ["/a.jpg"], "defaultValue image_list");
assert.deepEqual(
  defaults.a_link?.defaultValue,
  { href: "/impressum", label: "Impressum", newTab: true },
  "defaultValue link (inkl. newTab)",
);
assert.deepEqual(defaults.a_group?.defaultValue, { k: 1 }, "defaultValue group");
assert.deepEqual(defaults.a_repeater?.defaultValue, [{ k: 1 }], "defaultValue repeater");

// ── Kaputte Eingaben fliegen raus, statt als Feld zu erscheinen ────────────
const junk = normalizePropsSchema({
  ok: { type: "text" },
  falscherTyp: { type: "gibtsnicht" },
  keinObjekt: "nein",
  leer: null,
});
assert.deepEqual(Object.keys(junk), ["ok"], "nur gültige Einträge überleben");

// ── flatGroupChildKeys: die Dedupe, an der zwei Editoren hingen ────────────
// `coach_intro_1` führt `title` sowohl top-level als auch als Kind der flachen
// Gruppe `_g2_header`. Ohne Dedupe erscheint das Feld zweimal, beide Eingaben
// auf denselben Prop.
const claimed = flatGroupChildKeys(markers);
assert.ok(claimed.has("titel"), "Kind einer flachen Gruppe ist beansprucht");
assert.ok(claimed.has("innen"), "Kind einer flachen Gruppe in der flachen Gruppe ebenso");
assert.ok(claimed.has("tief"), "die verschachtelte flache Gruppe selbst ist ein Kind der äußeren");
assert.ok(!claimed.has("gruppe"), "die flache Gruppe selbst wird nicht beansprucht");
assert.ok(!claimed.has("liste"), "Geschwister außerhalb der Gruppe bleiben unberührt");

// Eine NORMALE Gruppe beansprucht nichts — ihre Werte liegen unter ihrem Key.
assert.equal(
  flatGroupChildKeys(normalizePropsSchema({
    g: { type: "group", schema: { a: { type: "text" } } },
  })).size,
  0,
  "eine normale Gruppe beansprucht keine Eltern-Keys",
);

console.log("props-schema roundtrip ok");
