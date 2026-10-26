/**
 * Die oeffentliche Basis-URL darf nicht in den Build wandern.
 *
 * Hintergrund: `next build` ersetzt jedes `process.env.NEXT_PUBLIC_*` durch sein
 * Literal — im Server-Output genauso wie im Client-Bundle. Bei `/sitemap.xml`
 * und `/robots.txt` landete der Wert sogar als fertige statische Datei im Image
 * (`.next/server/app/sitemap.xml.body`). Solange jeder Kunde einen eigenen Build
 * bekommt, faellt das nicht auf; sobald sich alle EIN Image teilen, liefert jede
 * Instanz die Domain des Build-Zeitpunkts aus — falsche Canonicals, falsche
 * OG-Tags, falsche Sitemap.
 *
 * Der Fix ist strukturell und darum leicht wieder kaputtzumachen: es genuegt,
 * irgendwo `process.env.NEXT_PUBLIC_SITE_URL` zu lesen statt `resolveSiteUrl()`
 * zu rufen. Dieser Check verbietet genau das.
 *
 *   pnpm check runtime-site-url
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const SCAN = ["app", "lib", "components"];

/** Einzige Stelle, die die Env-Variablen lesen darf. */
const RESOLVER = path.join("lib", "site-url.ts");

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) return walk(full);
    return /\.(ts|tsx)$/.test(full) ? [full] : [];
  });
}

const failures: string[] = [];

for (const base of SCAN) {
  for (const file of walk(path.join(ROOT, base))) {
    const rel = path.relative(ROOT, file);
    if (rel === RESOLVER) continue;
    const src = readFileSync(file, "utf-8");

    src.split("\n").forEach((line, i) => {
      if (line.trim().startsWith("//") || line.trim().startsWith("*")) return;
      if (/process\.env\.(NEXT_PUBLIC_)?SITE_URL/.test(line)) {
        failures.push(
          `${rel}:${i + 1}: liest SITE_URL direkt aus der Env. ` +
            `Stattdessen \`resolveSiteUrl()\` aus @/lib/site-url benutzen — sonst ` +
            `backt der Build die Domain ins Image.`,
        );
      }
    });
  }
}

// Die drei Routen, die absolute URLs ausliefern, muessen dynamisch bleiben.
for (const route of ["app/sitemap.ts", "app/robots.ts", "app/llms.txt/route.ts"]) {
  const src = readFileSync(path.join(ROOT, route), "utf-8");
  if (!src.includes("resolveSiteUrl")) {
    failures.push(
      `${route}: ruft resolveSiteUrl() nicht mehr auf. Diese Route liefert ` +
        `absolute URLs aus und wird ohne den Aufruf statisch vorgerendert — ` +
        `die Domain landet dann als fertige Datei im Image.`,
    );
  }
}

if (failures.length > 0) {
  console.error(`\n✗ ${failures.length} Fund(e):`);
  for (const f of failures) console.error(`    ${f}`);
  process.exit(1);
}

console.log("Basis-URL wird ueberall zur Laufzeit aufgeloest");
