/**
 * Ausführen: npx tsx scripts/check-runtime-css.ts
 *
 * Sichert die eine Sache, die man an `buildBuilderRuntimeCss()` still kaputt
 * machen kann: die KASKADEN-REGEL. Die generische style-Schicht steht in jedem
 * Block VOR den alten Spaltenwerten, also gewinnt die Spalte. Dreht jemand die
 * Reihenfolge um oder filtert style-Felder wieder heraus, schlägt das hier fehl.
 */
import assert from "node:assert/strict";
import { buildBuilderRuntimeCss } from "../lib/page-builder/runtime-css";
import type { BuilderPage } from "../lib/page-builder/types";

const page = {
  slug: "check",
  sections: [
    {
      id: 7,
      paddingX: 32,
      backgroundColor: "#f5f5f5",
      // Überschneidet sich absichtlich mit den Spalten darüber:
      style: { bg: "#fff", paddingX: 999, radius: 24, paddingYMobile: 12 },
      components: [
        {
          id: 3,
          stableId: "00000000-0000-4000-8000-000000000003",
          style: { paddingY: 20 },
          customCss: "background:rebeccapurple;}</style><script>alert(1)</script>{",
          customCssMobile: "color:white",
        },
      ],
    },
  ],
} as unknown as BuilderPage;

const css = buildBuilderRuntimeCss(page);

// 1. Spalte schlägt style — beide stehen drin, die Spalte steht hinten.
assert.ok(css.includes("padding-left:999px"), "style-paddingX fehlt ganz");
assert.ok(
  css.indexOf("padding-left:999px") < css.indexOf("padding-left:32px"),
  "KASKADEN-REGEL verletzt: Spaltenwert steht vor der style-Schicht",
);
assert.ok(
  css.indexOf("background-color:#fff") < css.indexOf("background-color:#f5f5f5"),
  "KASKADEN-REGEL verletzt: backgroundColor steht vor style.bg",
);

// 2. Kein style-Feld wird auf Section-Ebene weggefiltert (sonst tote Regler
//    im Design-Tab der Section).
assert.ok(css.includes("border-radius:24px"), "style.radius auf Section verschluckt");
assert.ok(css.includes("padding-top:12px"), "style.paddingYMobile auf Section verschluckt");

// 3. Mobile-Felder landen im Media-Query, nicht im Desktop-Teil.
const [desktop, mobile] = css.split("@media (max-width: 768px){");
assert.ok(!desktop.includes("padding-top:12px"), "Mobile-Wert im Desktop-Block");
assert.ok(mobile.includes("padding-top:12px"), "Mobile-Wert fehlt im Media-Query");

// 4. Komponenten-Ebene ist die innerste und damit spezifischste.
assert.ok(
  css.includes('[data-builder-component="00000000-0000-4000-8000-000000000003"]{padding-top:20px'),
  "Komponenten-Style fehlt oder hängt am falschen Selektor",
);

// 5. Freies CSS bleibt an der stabilen Blockinstanz und kann den style-Block
// weder schließen noch einen globalen Selektor einschleusen.
assert.ok(css.includes("background:rebeccapurple"), "Custom CSS fehlt");
assert.ok(mobile.includes("color:white"), "Mobiles Custom CSS fehlt");
assert.ok(!css.includes("</style>"), "Custom CSS kann den style-Block schließen");
assert.ok(!css.includes("<script>"), "Custom CSS enthält HTML");

console.log("check-runtime-css: ok");
