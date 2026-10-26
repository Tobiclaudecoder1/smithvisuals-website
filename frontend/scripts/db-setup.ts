import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

function getDbUrl() {
  const dbUrl = process.env.DATABASE_URL?.trim();

  if (!dbUrl) {
    throw new Error(
      "Missing DATABASE_URL. Copy .env.example to .env and point it at your Postgres " +
        "(the docker-compose service listens on localhost:5433 by default).",
    );
  }

  return dbUrl;
}

/** A representative slice of the schema — enough to catch a half-applied migration. */
const CORE_TABLES = [
  "pages",
  "page_sections",
  "components",
  "components_section",
  "nav_items",
  "system_settings",
  "blog_posts",
  "contact_requests",
  "contact_form_templates",
  "events",
  "quizzes",
  "testimonials",
  "legal_pages",
  "email_templates",
  "page_categories",
] as const;

const PRESETS = ["demo", "minimal"] as const;
type Preset = (typeof PRESETS)[number];

/**
 * `--preset=minimal` lässt die Beispielinhalte weg (Blog, Event, Quiz, Shop,
 * Kunden, Demo-Termine). Der Kern-Seed läuft immer: ohne Komponenten-Registry,
 * Seiten und Navigation ist die Installation nicht bedienbar.
 */
function getPreset(): Preset {
  const arg = process.argv.slice(2).find((a) => a.startsWith("--preset="));
  const value = (arg?.split("=")[1] ?? process.env.SEED_PRESET ?? "demo").trim();
  if (!PRESETS.includes(value as Preset)) {
    throw new Error(`Unbekanntes Preset "${value}". Erlaubt: ${PRESETS.join(", ")}.`);
  }
  return value as Preset;
}

function readSeed(file: string): string {
  return readFileSync(path.join(process.cwd(), "lib", "db", file), "utf-8");
}

async function main() {
  const dbUrl = getDbUrl();
  const preset = getPreset();

  console.log(`Setting up database (preset: ${preset})...\n`);

  // Phase 1: Apply the Drizzle migrations (lib/db/schema is the source of truth).
  console.log("Phase 1/3 — Applying Drizzle migrations ...");
  execSync("npx drizzle-kit migrate", { stdio: "inherit" });

  const client = new Client({ connectionString: dbUrl });
  await client.connect();

  try {
    // Phase 2: Sanity-check that the schema actually landed.
    console.log("\nPhase 2/3 — Verifying schema ...");
    const { rows } = await client.query<{ count: string }>(
      `SELECT count(*) FROM information_schema.tables
        WHERE table_schema = 'public' AND table_name = ANY($1)`,
      [[...CORE_TABLES]],
    );
    const tableCount = Number(rows[0].count);
    if (tableCount < CORE_TABLES.length) {
      throw new Error(
        `Schema verification failed: expected ${CORE_TABLES.length} core tables, found ${tableCount}. Check the migration output above.`,
      );
    }
    console.log(`  ✓ ${tableCount}/${CORE_TABLES.length} core tables present.\n`);

    // Phase 3: Seed neutral default data (components, pages, nav, settings)
    // und — je nach Preset — die Beispielinhalte. Jede Datei ist ein eigener
    // BEGIN/COMMIT-Block; eine Query pro Datei führt sie atomar aus.
    console.log("Phase 3/3 — Seeding default data from lib/db/seed.sql ...");
    await client.query(readSeed("seed.sql"));

    if (preset === "demo") {
      console.log("  … plus demo content from lib/db/seed-demo.sql");
      await client.query(readSeed("seed-demo.sql"));
    }

    // Immer zuletzt: die Seeds vergeben feste IDs, die Identity-Sequenzen
    // müssen danach nachgezogen werden — sonst kollidiert der erste INSERT
    // aus der Anwendung.
    await client.query(readSeed("seed-sequences.sql"));

    console.log(
      "\n" +
        JSON.stringify(
          {
            ok: true,
            action: "db:setup",
            schema: "migrated",
            tables: tableCount,
            preset,
            seed: "applied",
          },
          null,
          2,
        ),
    );
  } finally {
    await client.end();
  }
}

void main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
});
