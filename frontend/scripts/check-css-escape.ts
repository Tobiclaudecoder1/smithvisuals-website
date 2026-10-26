/**
 * Ausführen: npx tsx scripts/check-css-escape.ts
 *
 * `buildBuilderRuntimeCss()` ist eine Sicherheitsgrenze: das Ergebnis geht in
 * `<style dangerouslySetInnerHTML>` (builder-page-view.tsx, builder-extras.tsx)
 * und läuft bei jedem öffentlichen Besucher.
 *
 * Die generische style-Schicht ist durch `sanitizeStyleProps()` gedeckt — jeder
 * Farbwert muss dort eine Allowlist passieren. Die Legacy-Spalten sind es
 * nicht: `css`, `mobile_css`, `backgroundColor`, `align`, `display`, `overflow`
 * kommen als freier Text aus der Datenbank, `save-page.ts` schreibt sie mit
 * `nullableText()` ungeprüft. Zwei Ausbrüche muss `sealCssDeclarations()`
 * deshalb tot halten:
 *
 *   1. `}` verlässt den Scope   → `color:red} body{display:none}` gilt global
 *   2. `</style>` verlässt das Element → Stored XSS
 *
 * Und legitimes CSS muss weiter durchkommen, sonst ist der Filter nur eine
 * andere Art von Fehler.
 */
import assert from "node:assert/strict";
import { buildBuilderRuntimeCss, sealCssDeclarations } from "../lib/page-builder/runtime-css";
import { sanitizeStyleProps } from "../lib/page-builder/style-props";
import type { BuilderPage } from "../lib/page-builder/types";

/** Eine Seite, bei der jedes freitextfähige Feld einen Ausbruch versucht. */
function poisonedPage(payload: string): BuilderPage {
  return {
    slug: "check",
    css: payload,
    sections: [
      {
        id: 1,
        css: payload,
        mobileCss: payload,
        backgroundColor: payload,
        display: payload,
        overflow: payload,
        components: [
          {
            id: 2,
            css: payload,
            mobileCss: payload,
            align: payload,
            mobileAlign: payload,
          },
        ],
      },
    ],
  } as unknown as BuilderPage;
}

// 1. Der Klammer-Ausbruch. Keine der Nutzlasten darf eine eigene Regel öffnen.
const braceVectors = [
  "color:red} body{display:none",
  "color:red}body{display:none}.x{",
  "#fff} html{opacity:0",
  "left} *{color:red",
  "}@media all{body{display:none}}",
];
for (const vector of braceVectors) {
  const css = buildBuilderRuntimeCss(poisonedPage(vector));
  assert.ok(!/body\s*\{/i.test(css), `Scope-Ausbruch: ${vector}`);
  assert.ok(!/html\s*\{/i.test(css), `Scope-Ausbruch: ${vector}`);
  assert.ok(!/\*\s*\{/.test(css), `Scope-Ausbruch: ${vector}`);
  assert.ok(!/@media all/i.test(css), `At-Rule eingeschleust: ${vector}`);
}

// 2. Der Element-Ausbruch. `</style` in irgendeiner Schreibweise beendet den
//    Block im Browser — danach ist alles HTML.
const elementVectors = [
  "color:red</style><script>alert(1)</script>",
  "color:red</STYLE><img src=x onerror=alert(1)>",
  "color:red</StYlE ><script>alert(1)</script>",
  "content:'</style><script>alert(1)</script>'",
];
for (const vector of elementVectors) {
  const css = buildBuilderRuntimeCss(poisonedPage(vector));
  assert.ok(!/<\/\s*style/i.test(css), `Style-Element verlassen: ${vector}`);
}

// 3. Direkt auf dem Filter, damit ein Refactor der Aufrufer nicht unbemerkt
//    an ihm vorbeigeht.
assert.equal(
  sealCssDeclarations("color:red} body{display:none"),
  "color:red bodydisplay:none",
  "Filter normalisiert anders als erwartet",
);

// 4. Legitimes CSS überlebt unverändert — Filter, die zu viel wegnehmen, sind
//    genauso ein Fehler wie Filter, die zu wenig nehmen.
const legit = [
  "color:#ffffff",
  "background:linear-gradient(90deg,#000 0%,#fff 100%)",
  "letter-spacing:.05em;text-transform:uppercase",
  "box-shadow:0 1px 2px rgb(0 0 0 / 0.1)",
  "background-image:url(https://cdn.example.com/a.png)",
  "font-family:'Roboto Slab',serif",
  "grid-template-columns:repeat(3,1fr)",
];
for (const declaration of legit) {
  assert.equal(
    sealCssDeclarations(declaration),
    declaration,
    `Legitimes CSS beschaedigt: ${declaration}`,
  );
}

// 5. Der Weg, den die style-Schicht nimmt: dort greift die Allowlist, nicht der
//    Filter. Ein Ausbruchsversuch als Farbwert wird komplett verworfen.
const poisonedStyle = sanitizeStyleProps({
  bg: "#fff}</style><script>alert(1)</script>",
  text: "red} body{display:none",
  accent: "#0af",
});
assert.equal(poisonedStyle.bg, undefined, "sanitizeStyleProps liess bg durch");
assert.equal(poisonedStyle.text, undefined, "sanitizeStyleProps liess text durch");
assert.equal(poisonedStyle.accent, "#0af", "sanitizeStyleProps verwarf eine gueltige Farbe");

// 6. Die Seite als Ganzes bleibt benutzbar: der Scope-Selektor steht noch da.
const normal = buildBuilderRuntimeCss({
  slug: "check",
  sections: [{ id: 1, backgroundColor: "#f5f5f5", components: [] }],
} as unknown as BuilderPage);
assert.ok(normal.includes("background-color:#f5f5f5"), "normales CSS verschwunden");

console.log("css-escape: Klammer- und Element-Ausbruch geschlossen, legitimes CSS unveraendert.");
