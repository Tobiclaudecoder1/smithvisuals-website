/**
 * Ein Modul-Gate muss VOR jeder Suspense-Grenze stehen.
 *
 * Hintergrund: `app/(admin)/layout.tsx` hat `children` in ein <Suspense>
 * gewickelt. Damit waren die Antwort-Header raus, bevor irgendeine Seite ihr
 * `notFound()` erreichte — `/admin/shop` antwortete bei ausgeschaltetem Modul
 * mit HTTP 200 und streamte den 404-Inhalt hinterher. Kein Datenleck (die
 * Query steht hinter dem Guard), aber jeder Client, der auf den Status schaut,
 * bekam die falsche Antwort.
 *
 * Der Fix ist strukturell und darum leicht wieder kaputtzumachen: es genuegt,
 * ein Gate in die gestreamte Unterkomponente zu schreiben, so wie es 15 Seiten
 * vorher taten. Dieser Check parst deshalb keine Semantik, sondern die
 * Reihenfolge: taucht in einer Datei ein `<Suspense` vor dem Modul-Gate auf,
 * steht das Gate zu spaet.
 *
 *   pnpm check module-gate-status
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ADMIN_DIR = path.join(process.cwd(), "app", "(admin)");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) return walk(full);
    return full.endsWith(".tsx") ? [full] : [];
  });
}

/**
 * Gemessen wird die Position des `notFound()`, nicht die von
 * `getModuleConfig()`. Eine Seite darf die Modul-Konfiguration lesen, ohne
 * sich an ihr zu gaten: `/admin/settings/modules` rendert daraus die Schalter
 * und muss immer erreichbar bleiben — gaete sie sich selbst, koennte niemand
 * ein Modul je wieder einschalten.
 */
const failures: string[] = [];

// Das Layout darf `children` nicht in eine Suspense-Grenze legen — sonst ist
// jede Seite darunter betroffen, egal wie sauber sie selbst gebaut ist.
const layout = path.join(ADMIN_DIR, "layout.tsx");
const layoutSrc = readFileSync(layout, "utf-8");
if (/<Suspense/.test(layoutSrc)) {
  failures.push(
    `${path.relative(process.cwd(), layout)}: <Suspense> im Admin-Layout. ` +
      `Es umschliesst children und laesst die Header vor jedem Modul-Gate raus.`,
  );
}

for (const file of walk(ADMIN_DIR)) {
  const src = readFileSync(file, "utf-8");
  if (!src.includes("getModuleConfig") || !src.includes("notFound()")) continue;

  const gateAt = src.indexOf("notFound()");
  const suspenseAt = src.indexOf("<Suspense");
  if (suspenseAt !== -1 && suspenseAt < gateAt) {
    const line = src.slice(0, gateAt).split("\n").length;
    failures.push(
      `${path.relative(process.cwd(), file)}:${line}: Modul-Gate steht hinter ` +
        `einer <Suspense>-Grenze. Hoch in den Default-Export ziehen, sonst ` +
        `antwortet die Route mit 200 statt 404.`,
    );
  }
}

if (failures.length > 0) {
  console.error(`\n✗ ${failures.length} Modul-Gate(s) zu spaet:`);
  for (const f of failures) console.error(`    ${f}`);
  console.error(
    "\nEin Gate hinter einer Suspense-Grenze liefert 404-Inhalt in einer " +
      "200-Antwort. Der Guard gehoert in den Default-Export, vor das <Suspense>.",
  );
  process.exit(1);
}

console.log("alle Modul-Gates stehen vor ihrer Suspense-Grenze");
