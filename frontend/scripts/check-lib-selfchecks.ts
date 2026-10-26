// Führt jeden Modul-Selbstcheck aus: `lib/**/__check*.ts`.
//
// Die Konvention „ein __check.ts pro nicht-trivialem Modul" gab es schon
// (shop, pages, redirects, search), aber `pnpm check` sammelt nur
// `scripts/check-*` ein — die acht Dateien liefen also nur, wenn jemand sie von
// Hand aufrief. Ein Selbstcheck, den niemand startet, ist kein Selbstcheck.
//
// Gefunden wird per Verzeichnis-Scan, nicht per Liste: ein neues Modul mit
// eigenem __check.ts ist automatisch dabei, ohne Eintrag hier.
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import path from "node:path";

const LIB = path.join(process.cwd(), "lib");

function findChecks(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return findChecks(full);
    return /^__check.*\.ts$/.test(entry.name) ? [full] : [];
  });
}

const checks = findChecks(LIB).sort();

if (checks.length === 0) {
  console.error("Kein lib/**/__check*.ts gefunden — das ist mit hoher Wahrscheinlichkeit ein Fehler.");
  process.exit(1);
}

const failed: string[] = [];

for (const file of checks) {
  const rel = path.relative(process.cwd(), file);
  try {
    execFileSync("npx", ["tsx", rel], { encoding: "utf-8", stdio: ["ignore", "pipe", "pipe"] });
  } catch (error) {
    const err = error as { stdout?: string; stderr?: string };
    failed.push(rel);
    console.error(`\n✗ ${rel}\n${err.stdout ?? ""}${err.stderr ?? ""}`);
  }
}

if (failed.length > 0) {
  console.error(`\n${failed.length}/${checks.length} Modul-Selbstchecks fehlgeschlagen.`);
  process.exit(1);
}

console.log(`ok: ${checks.length} Modul-Selbstchecks grün`);
