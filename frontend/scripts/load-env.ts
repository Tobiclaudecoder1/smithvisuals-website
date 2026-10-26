import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

/**
 * Laedt `.env` (oder `$ENV_FILE`) relativ zum cwd.
 *
 * Die echte Datei liegt im Repo-Root neben `docker-compose.yml`, weil Compose
 * `${POSTGRES_PORT}` & Co. nur von dort interpoliert. `frontend/.env` ist ein
 * versionierter Symlink darauf — eine Datei, zwei Leser.
 *
 * Der Symlink ist der Grund fuer die Fehlerbehandlung hier: Git speichert ihn
 * als Modus 120000, aber ein Checkout unter Windows ohne Symlink-Rechte legt
 * stattdessen eine *Textdatei* mit dem Inhalt `../.env` an. Die parst
 * `loadEnvFile` klaglos zu null Variablen, und der Fehler taucht erst viel
 * spaeter als "Missing DATABASE_URL" auf. Lieber hier laut sein.
 */
export function loadProjectEnv() {
  const candidate = process.env.ENV_FILE?.trim() ?? ".env";
  const envPath = path.join(process.cwd(), candidate);

  // Im Container gibt es keine .env — `.dockerignore` schliesst sie aus, und
  // die Werte kommen stattdessen aus dem `environment`-Block von
  // docker-compose. Die Datei gewinnt weiterhin, wenn sie da ist; fehlt sie,
  // ist eine bereits gesetzte DATABASE_URL der Beleg dafuer, dass jemand
  // anderes die Umgebung gefuellt hat. Erst wenn auch die fehlt, ist der
  // ausfuehrliche Fehler unten der richtige.
  if (!existsSync(envPath) && process.env.DATABASE_URL) {
    return;
  }

  if (!existsSync(envPath)) {
    throw new Error(
      `Keine Env-Datei unter ${envPath}.\n` +
        `Die echte Datei gehoert in den Repo-Root, neben docker-compose.yml:\n` +
        `    cp .env.example .env\n` +
        `und ${path.basename(process.cwd())}/.env ist ein Symlink darauf:\n` +
        `    ln -s ../.env ${candidate}`,
    );
  }

  // Windows-Checkout ohne Symlink-Unterstuetzung: reregulaere Datei, deren
  // gesamter Inhalt ein Pfad ist.
  if (statSync(envPath).isFile() && !statSync(envPath).isSymbolicLink()) {
    const raw = readFileSync(envPath, "utf-8").trim();
    if (raw && !raw.includes("=") && raw.split("\n").length === 1) {
      throw new Error(
        `${envPath} enthaelt nur den Pfad "${raw}" statt Env-Variablen.\n` +
          `Das passiert bei einem Checkout ohne Symlink-Rechte (Windows ohne\n` +
          `Developer Mode / core.symlinks=false). Ersetze die Datei durch einen\n` +
          `echten Symlink, oder kopiere die Root-.env hierher — dann aber daran\n` +
          `denken, dass Aenderungen an Ports und Credentials in BEIDEN Dateien\n` +
          `stehen muessen.`,
      );
    }
  }

  process.loadEnvFile(envPath);
}
