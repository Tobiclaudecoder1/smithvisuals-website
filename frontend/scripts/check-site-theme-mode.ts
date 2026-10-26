/**
 * Selbst-Check für den Modus des seitenweiten Themes.
 * Ausführen: npx tsx scripts/check-site-theme-mode.ts
 *
 * Hintergrund: Der Dunkelmodus war im Root-Layout hart abgeschaltet
 * (`forcedTheme="light"`), der Theme-Editor hat trotzdem eine komplette
 * Dunkel-Hälfte gepflegt — das erzeugte `.dark`-CSS konnte nie greifen.
 * Jetzt entscheidet `SiteTheme.mode`, welche Hälfte überhaupt ausgegeben wird.
 * Wird das wieder verdreht, kommt entweder totes CSS in jede Seite oder die
 * aktive Hälfte fehlt — beides fällt hier durch.
 *
 * Kein Test-Framework — ein Assert-Skript reicht für zwei Funktionen.
 */
import assert from "node:assert/strict";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

async function main() {
  // Erst nach loadProjectEnv(): lib/theme/site-theme.ts zieht über den
  // Settings-Store lib/db/client.ts herein, das beim Import den Pool öffnet.
  const { buildSiteThemeCss } = await import("../lib/theme/site-theme");

  const halves = { light: { text: "#111111" }, dark: { text: "#eeeeee" } } as const;

  const light = buildSiteThemeCss({ ...halves, mode: "light" });
  assert.ok(light.includes("#111111"), "mode=light gibt die Hell-Haelfte aus");
  assert.ok(!light.includes("#eeeeee"), "mode=light gibt KEIN totes .dark-CSS aus");

  const dark = buildSiteThemeCss({ ...halves, mode: "dark" });
  assert.ok(dark.includes("#eeeeee"), "mode=dark gibt die Dunkel-Haelfte aus");
  assert.ok(!dark.includes("#111111"), "mode=dark gibt KEIN totes :not(.dark)-CSS aus");

  const system = buildSiteThemeCss({ ...halves, mode: "system" });
  assert.ok(
    system.includes("#111111") && system.includes("#eeeeee"),
    "mode=system braucht beide Haelften",
  );

  // Die Selektoren muessen sich gegenseitig ausschliessen und spezifischer sein
  // als :root/.dark in globals.css, sonst entscheidet die Quellreihenfolge.
  assert.ok(system.includes(":root:not(.dark)"), "Hell haengt an :root:not(.dark)");
  assert.ok(system.includes(":root.dark"), "Dunkel haengt an :root.dark");

  assert.equal(
    buildSiteThemeCss({ mode: "system", light: {}, dark: {} }),
    "",
    "leeres Theme erzeugt gar kein CSS",
  );

  console.log("✓ check:site-theme-mode — alle Assertions gruen");
}

void main();
