/**
 * Selbst-Check für die generische Style-Schicht des Page-Builders.
 * Ausführen: npx tsx scripts/check-style-props.ts
 *
 * Zwei Dinge, die hier kaputtgehen dürfen und niemand merkt es:
 * 1. `sanitizeStyleProps()` ist die EINZIGE Verteidigung vor CSS-Injection —
 *    die Werte landen roh in einem `<style>`-Block, und jsonb prüft nichts.
 * 2. `styleToDeclarations()` erzeugt die Variablen-Overrides, auf denen die
 *    ganze Idee beruht (Tailwind `@theme inline`). Ein Tippfehler im
 *    Variablennamen fällt visuell kaum auf, wirkt aber überall.
 *
 * Kein Test-Framework — ein Assert-Skript reicht für eine Datei.
 */
import assert from "node:assert/strict";

import {
  resolveInherited,
  sanitizeStyleProps,
  styleToDeclarations,
  styleToMobileDeclarations,
  styleToNestedRules,
  STYLE_FIELDS,
  THEME_COLOR_TOKENS,
} from "../lib/page-builder/style-props";

// ---------------------------------------------------------------------------
// 1. resolveInherited — innerster Wert gewinnt, undefined überschreibt nicht.
// ---------------------------------------------------------------------------
assert.deepEqual(
  resolveInherited([
    { text: "#111", fontScale: 1.5 },
    { text: "#222" },
  ]),
  { text: "#222", fontScale: 1.5 },
);

assert.deepEqual(
  resolveInherited([{ text: "#111" }, { text: undefined, bg: "#fff" }]),
  { text: "#111", bg: "#fff" },
  "undefined aus der inneren Ebene hat den geerbten Wert gelöscht",
);

assert.deepEqual(resolveInherited([]), {});

// ---------------------------------------------------------------------------
// 2. sanitizeStyleProps — Schreibgrenze.
// ---------------------------------------------------------------------------

// Unbekannte Keys fliegen raus.
assert.deepEqual(
  sanitizeStyleProps({ text: "#111", nope: "x", __proto__: "y" }),
  { text: "#111" },
);

// Zahlen werden geklemmt, nicht verworfen.
assert.equal(sanitizeStyleProps({ fontScale: 99 }).fontScale, 2);
assert.equal(sanitizeStyleProps({ fontScale: 0 }).fontScale, 0.75);
assert.equal(sanitizeStyleProps({ weightShift: 7 }).weightShift, 2);
assert.equal(sanitizeStyleProps({ opacity: -3 }).opacity, 0);
assert.equal(sanitizeStyleProps({ lineHeight: 5 }).lineHeight, 1.6);
assert.equal(sanitizeStyleProps({ letterSpacing: -9 }).letterSpacing, -0.05);
assert.equal(sanitizeStyleProps({ fontScale: "1.5" }).fontScale, undefined);
assert.equal(sanitizeStyleProps({ fontScale: Number.NaN }).fontScale, undefined);

// Enums.
assert.equal(sanitizeStyleProps({ align: "justify" }).align, undefined);
assert.equal(sanitizeStyleProps({ align: "center" }).align, "center");
assert.equal(sanitizeStyleProps({ shadow: "drop" }).shadow, undefined);
assert.equal(sanitizeStyleProps({ fontFamily: "comic" }).fontFamily, undefined);

// Injection-Versuche. Diese drei sind der eigentliche Grund für die Datei.
for (const evil of ["#fff;}body{display:none", "red;background:url(x)", "<script>"]) {
  assert.equal(
    sanitizeStyleProps({ text: evil, hover: { bg: evil } }).text,
    undefined,
    `Injection kam durch: ${evil}`,
  );
  assert.equal(sanitizeStyleProps({ hover: { bg: evil } }).hover, undefined);
}

// Kein erlaubter Wert enthält je ein Sonderzeichen, das aus dem Block ausbricht.
for (const key of ["text", "muted", "heading", "accent", "bg", "border"] as const) {
  for (const evil of ["}", ";", "<", "url(x)", "expression(1)", "var(--x);}"]) {
    assert.equal(sanitizeStyleProps({ [key]: evil })[key], undefined, `${key}: ${evil}`);
  }
}

// Gültige Farbformen kommen durch.
for (const ok of ["#fff", "#1a1a1a", "#1a1a1aff", "rgb(0 0 0)", "rgba(0,0,0,.5)", "hsl(24 92% 52%)", "transparent", "currentColor", "token:primary"]) {
  assert.equal(sanitizeStyleProps({ text: ok }).text, ok, `verworfen, obwohl gültig: ${ok}`);
}
assert.equal(sanitizeStyleProps({ text: "token:sidebar" }).text, undefined);

// Benannte Farben und getippte var()-Referenzen überleben das Speichern. Vorher
// nahm das Textfeld im Design-Tab „red" an, die Canvas färbte sofort um, und
// sanitizeStyleProps() warf den Wert beim Speichern kommentarlos weg.
for (const ok of ["red", "tomato", "rebeccapurple", "var(--primary)", "var( --brand-1 )"]) {
  assert.equal(sanitizeStyleProps({ text: ok }).text, ok, `verworfen, obwohl harmlos: ${ok}`);
}

// Nicht-Objekte.
assert.deepEqual(sanitizeStyleProps(null), {});
assert.deepEqual(sanitizeStyleProps("#fff"), {});
assert.deepEqual(sanitizeStyleProps([1, 2]), {});

// ---------------------------------------------------------------------------
// 3. styleToDeclarations — das Variablen-Mapping.
// ---------------------------------------------------------------------------
const scaled = styleToDeclarations({ fontScale: 2 });
assert.ok(scaled.includes("--text-base:calc(1rem * 2)"), scaled);
assert.ok(scaled.includes("--text-9xl:calc(8rem * 2)"), scaled);

const shifted = styleToDeclarations({ weightShift: 1 });
assert.ok(shifted.includes("--font-weight-normal:500"), shifted);
// Geklemmt: 900 + 100 bleibt 900.
assert.ok(shifted.includes("--font-weight-black:900"), shifted);
assert.ok(styleToDeclarations({ weightShift: -2 }).includes("--font-weight-thin:100"));

// Selbstbezug wird ausgelassen: `--primary:var(--primary)` wäre zyklisch und
// würde die Property (und die Zeile daneben) ungültig machen.
const selfRef = styleToDeclarations({ accent: "token:primary" });
assert.ok(!selfRef.includes("--primary:"), selfRef);
assert.ok(selfRef.includes("--accent:var(--primary)"), selfRef);
assert.ok(styleToDeclarations({ accent: "token:accent" }).includes("--primary:var(--accent)"));

// Akzent setzt auch die zugehörige Schriftfarbe. Ohne das bleibt
// --primary-foreground auf dem hellen Default und jeder
// `bg-primary text-primary-foreground`-Button ist bei hellem Akzent unlesbar.
assert.ok(styleToDeclarations({ accent: "#ffe066" }).includes("--primary-foreground:#111111"));
assert.ok(styleToDeclarations({ accent: "#1a3d7c" }).includes("--accent-foreground:#ffffff"));
assert.ok(styleToDeclarations({ accent: "rgb(255, 224, 102)" }).includes("--primary-foreground:#111111"));
// Nicht berechenbar (Token/benannte Farbe) → lieber nichts setzen als raten.
assert.ok(!styleToDeclarations({ accent: "token:accent" }).includes("-foreground:"));
// Der heading-Stack referenziert --font-heading selbst → nur `font-family`.
const headingFont = styleToDeclarations({ fontFamily: "heading" });
assert.ok(!headingFont.includes("--font-heading:"), headingFont);
assert.ok(headingFont.startsWith("font-family:var(--font-heading)"), headingFont);
assert.ok(styleToDeclarations({ fontFamily: "serif" }).includes("--font-heading:var(--font-source-serif)"));
assert.ok(styleToDeclarations({ text: "#111" }).includes("--foreground:#111"));
assert.ok(styleToDeclarations({ muted: "#999" }).includes("--muted-foreground:#999"));
assert.ok(styleToDeclarations({ bg: "#fff" }).includes("background-color:#fff"));
assert.ok(styleToDeclarations({ italic: true }).includes("font-style:italic"));
assert.ok(styleToDeclarations({ shadow: "md" }).includes("box-shadow:0 4px 6px -1px"));
assert.ok(styleToDeclarations({ paddingX: 24 }).includes("padding-left:24px"));

// Negative Laufweite darf kein `+ -0.05em` erzeugen.
const tracking = styleToDeclarations({ letterSpacing: -0.05 });
assert.ok(!tracking.includes("+ -"), tracking);
assert.ok(tracking.includes("--tracking-normal:calc(0em - 0.05em)"), tracking);
assert.ok(styleToDeclarations({ letterSpacing: 0.1 }).includes("--tracking-tighter:calc(-0.05em + 0.1em)"));

// `heading` gehört NICHT in die Deklarationen (es gibt keine Variable dafür).
assert.equal(styleToDeclarations({ heading: "#111" }), "");
// Mobile-Felder ebenfalls nicht.
assert.equal(styleToDeclarations({ paddingXMobile: 8 }), "");
assert.equal(styleToMobileDeclarations({ paddingXMobile: 8 }), "padding-left:8px;padding-right:8px");
assert.equal(styleToDeclarations({}), "");

// Kein Wert enthält je ein `;` innerhalb einer Deklaration — styleToCssVars
// splittet darauf.
for (const decl of styleToDeclarations(sanitizeStyleProps({
  text: "rgba(0,0,0,.5)", fontScale: 1.2, shadow: "lg", letterSpacing: 0.02,
})).split(";")) {
  assert.ok(decl.includes(":"), `kaputte Deklaration: ${decl}`);
}

// ---------------------------------------------------------------------------
// 4. styleToNestedRules — was nicht per Variable geht.
// ---------------------------------------------------------------------------
assert.equal(styleToNestedRules({}, ".x"), "");
assert.equal(
  styleToNestedRules({ heading: "#111" }, ".x"),
  ".x :is(h1,h2,h3,h4,h5,h6){color:#111}",
);
assert.equal(
  styleToNestedRules({ hover: { bg: "token:accent", scale: 1.05 } }, ".x"),
  ".x:hover{background-color:var(--accent);transform:scale(1.05)}",
);

// ---------------------------------------------------------------------------
// 5. STYLE_FIELDS bleibt an StyleProps gekoppelt.
// ---------------------------------------------------------------------------
const keys = new Set<string>();
for (const field of STYLE_FIELDS) {
  assert.ok(!keys.has(field.key), `Feld doppelt in STYLE_FIELDS: ${field.key}`);
  keys.add(field.key);
  assert.ok(field.label, `${field.key} hat kein Label`);
  if (field.control === "select") {
    assert.ok(field.options && field.options.length > 0, `${field.key}: select ohne options`);
  }
  if (field.control === "slider") {
    assert.equal(typeof field.min, "number", `${field.key}: slider ohne min`);
    assert.equal(typeof field.max, "number", `${field.key}: slider ohne max`);
  }
}

console.log(
  `OK — ${STYLE_FIELDS.length} Style-Felder, ${THEME_COLOR_TOKENS.length} Theme-Farben; ` +
    `Sanitizing, Vererbung und Variablen-Mapping verhalten sich wie erwartet.`,
);
