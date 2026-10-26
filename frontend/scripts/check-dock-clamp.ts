/**
 * Selbst-Check für die Positions-Klemme der schwebenden Editor-Panels.
 * Ausführen: npx tsx scripts/check-dock-clamp.ts
 *
 * Hintergrund: `DockPanel` persistiert x/y eines losgelösten Panels in
 * localStorage. Die Werte gelten für den Viewport von damals — wird die Seite
 * auf einem kleineren Bildschirm geöffnet, läge das Panel ohne Klemme außerhalb
 * und wäre wegen `position: fixed` auch nicht wegscrollbar. Deshalb läuft
 * `clampFloatToViewport()` beim Mount, beim Resize und während des Ziehens; sie
 * muss idempotent sein und immer einen greifbaren Rest im Viewport lassen.
 *
 * Kein Test-Framework — ein Assert-Skript reicht für eine Funktion.
 */
import assert from "node:assert/strict";

import { clampFloatToViewport } from "../components/pagebuilder/editor/editor-utils";

const clamp = (x: number, y: number, w = 320, vw = 1440, vh = 900) =>
  clampFloatToViewport(x, y, w, vw, vh);

// Innerhalb des Viewports bleibt alles unverändert.
assert.deepEqual(clamp(200, 120), { x: 200, y: 120 }, "Position im Viewport bleibt");

// Der gemeldete Fall: am 2560px-Monitor nach rechts gezogen, am 1440px-Laptop
// geöffnet. 2480 läge komplett außerhalb.
assert.deepEqual(clamp(2480, 120), { x: 1360, y: 120 }, "zu weit rechts wird hereingeholt");
assert.deepEqual(clamp(200, 1400), { x: 200, y: 852 }, "zu weit unten wird hereingeholt");
assert.deepEqual(clamp(-9999, -9999), { x: -232, y: 0 }, "links/oben: 80px bleiben greifbar");

// Nach der Korrektur ist immer ein Streifen sichtbar: rechte Kante > 0,
// linke Kante < Viewport-Breite, Kopfzeile im Bild.
for (const [x, y, w, vw, vh] of [
  [5000, 5000, 720, 1280, 720],
  [-5000, -5000, 240, 800, 600],
  [0, 0, 320, 400, 300],
] as const) {
  const p = clampFloatToViewport(x, y, w, vw, vh);
  assert.ok(p.x + w > 0 && p.x < vw, `sichtbar in x (${x}/${w}/${vw})`);
  assert.ok(p.y >= 0 && p.y < vh, `sichtbar in y (${y}/${vh})`);
  assert.deepEqual(
    clampFloatToViewport(p.x, p.y, w, vw, vh),
    p,
    "idempotent — Mount und Resize dürfen beliebig oft laufen",
  );
}

console.log("✓ check:dock-clamp — alle Assertions grün");
