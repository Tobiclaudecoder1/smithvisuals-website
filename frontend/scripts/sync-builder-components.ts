// ---------------------------------------------------------------------------
// Sync the code-side page-builder component registry into the `components`
// table, so the admin UI offers every component the code actually ships.
//
//   npm run sync:builder-components
// ---------------------------------------------------------------------------
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

async function main() {
  // Imported after loadProjectEnv(): lib/db/client.ts opens the pool on import.
  const { sql } = await import("drizzle-orm");
  const { db } = await import("../lib/db/client");
  const { components } = await import("../lib/db/schema");
  const { getBuilderRegistryEntries } = await import(
    "../components/pagebuilder/shared/component-registry"
  );
  const { resolveComponentSchema } = await import("../lib/site/schemas");

  // Der Code ist die Quelle: `lib/site/schemas/components.ts` wird 1:1 in die
  // Spalte geschrieben. Früher stand hier das Gegenteil ("a schema curated in
  // the DB is the source of truth") — zusammen mit dem bedingungslosen
  // `excluded.default_props` unten war das der Drift-Motor: Code-Defaults
  // wanderten, das DB-Schema blieb stehen, und Felder verschwanden aus dem
  // Editor, ohne dass irgendwo ein Fehler auftauchte.
  const rows = getBuilderRegistryEntries().map((entry) => ({
    key: entry.key,
    name: entry.name,
    isActive: true,
    defaultProps: entry.defaultProps as Record<string, unknown>,
    propsSchema: resolveComponentSchema(entry.key, {}, entry.defaultProps),
  }));

  await db
    .insert(components)
    .values(rows)
    .onConflictDoUpdate({
      target: components.key,
      set: {
        name: sql`excluded.name`,
        isActive: sql`excluded.is_active`,
        // Ein leeres `defaultProps` im Registry-Eintrag heißt „keine Meinung",
        // nicht „leeren". 20 der 79 Einträge sind so und beziehen ihre
        // Demo-Werte aus lib/db/seed.sql — ein bedingungsloses
        // `excluded.default_props` hat die bei jedem Sync gelöscht.
        defaultProps: sql`case when excluded.default_props = '{}'::jsonb
                               then ${components.defaultProps}
                               else excluded.default_props end`,
        propsSchema: sql`excluded.props_schema`,
      },
      // Im Admin gebaute HTML-Komponenten haben keinen Code — ihre DB-Zeile
      // ist die Quelle und darf vom Sync nicht überschrieben werden.
      setWhere: sql`${components.renderMode} <> 'html'`,
    });

  console.log(JSON.stringify({ ok: true, syncedComponents: rows.length }, null, 2));
  process.exit(0);
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
