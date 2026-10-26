import { Table, getTableColumns, getTableName, is, sql, type SQL } from "drizzle-orm";
import { getTableConfig, type PgColumn, type PgTable } from "drizzle-orm/pg-core";
import { db } from "@/lib/db/client";
import * as schema from "@/lib/db/schema";

// ---------------------------------------------------------------------------
// Backup & restore for /admin/settings/data.
//
// WHAT IS IN A BACKUP
// Every table in lib/db/schema — derived, not hand-listed, so a table added
// tomorrow is in tomorrow's backup — EXCEPT better-auth's credential tables:
//
//   auth_account       scrypt password hashes + OAuth access/refresh tokens
//   auth_session       live session tokens
//   auth_verification  e-mail / password-reset tokens
//
// A backup is a JSON file an admin downloads onto a laptop. Password hashes and
// live session tokens must not travel in it, so they don't.
//
// `auth_user` IS included: 13 app tables carry a FK to it, so without the user
// rows a restore into an empty database cannot satisfy those constraints. The
// consequence — stated in the UI — is that a restore brings identities back but
// NOT the ability to log in. After restoring into a fresh database, create a
// login with `tsx scripts/create-admin.ts <email> <password>`; every other user
// needs a password reset.
//
// HOW A RESTORE WORKS
// One transaction: TRUNCATE every table in the payload, then INSERT the rows
// verbatim (ids preserved, FK order respected), then fast-forward the identity
// sequences. Importing the same file twice therefore leaves the database
// byte-identical — see `npm run check:data-roundtrip`.
//
// `auth_user` is the one exception: it is merged (ON CONFLICT (id) DO UPDATE),
// never truncated. Deleting users cascades into auth_session/auth_account and
// would log the operator out of the restore they are running. A backup user
// whose e-mail already belongs to a *different* id is a genuine conflict — the
// unique index rejects it and the whole transaction rolls back.
//
// SECRETS
// system_settings is a key → jsonb bag that holds LIVE credentials: the SMTP
// password, the Stripe secret + webhook keys, the AI provider key, the REST API
// key/token. They are replaced by REDACTED on the way out (see SETTING_SECRETS)
// and taken from the database, not from the file, on the way back in — so a
// downloaded backup carries no usable credential and restoring one does not
// wipe working mail or payments. Restoring into a FRESH database leaves those
// fields empty, i.e. visibly unconfigured, never a fake credential.
// ---------------------------------------------------------------------------

export type Row = Record<string, unknown>;
export type Backup = Record<string, Row[]>;

/** `db` or a transaction handle — both can run a raw statement. */
type Executor = { execute: (query: SQL) => Promise<unknown> };

const EXCLUDED = new Set(["auth_account", "auth_session", "auth_verification"]);
const AUTH_USER = "auth_user";
const SETTINGS = "system_settings";

/** What an export writes instead of a secret, and what a restore reads back. */
export const REDACTED = "__REDACTED__";

/**
 * `system_settings.key` → the fields of its jsonb that are credentials.
 * Every writer of a secret-bearing key belongs here:
 *   lib/email/smtp.ts, lib/payments/stripe-store.ts (lib/payments/types.ts),
 *   lib/ai/ai-helper.ts, lib/settings/api-config.ts.
 * Publishable/public halves (stripe.publishableKey, smtp.email) stay in the
 * backup — they are not credentials and a restore should reproduce them.
 *
 * An explicit list, so a NEW secret-bearing setting leaks until it is
 * added here. Deliberate — a name heuristic ("anything called *key*") would
 * silently redact publishableKey and break a restore. check:data-roundtrip
 * proves the mechanism; keeping the list honest is a review job.
 */
const SETTING_SECRETS: Record<string, readonly string[]> = {
  smtp: ["password"],
  stripe: ["secretKey", "webhookSecret"],
  ai: ["api_key"],
  api_config: ["api_key", "api_token"],
};

/** The jsonb of a system_settings row, or null when it is not an object. */
function settingsValue(row: Row): Record<string, unknown> | null {
  const v = row.value;
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null;
}

/** Non-empty secrets of one system_settings row → REDACTED. */
function redactRow(row: Row): Row {
  const fields = SETTING_SECRETS[String(row.key)];
  const value = fields && settingsValue(row);
  if (!value) return row;

  let out: Record<string, unknown> | null = null;
  for (const field of fields) {
    if (typeof value[field] !== "string" || value[field] === "") continue;
    out ??= { ...value };
    out[field] = REDACTED;
  }
  return out ? { ...row, value: out } : row;
}

/**
 * Put the LIVE secret back wherever the payload carries a redaction marker.
 * Must run before restoreBackup's TRUNCATE, which is why it reads through `db`
 * up front rather than inside the transaction.
 */
async function unredactSettings(rows: Row[]): Promise<Row[]> {
  const marked = rows.some((row) => {
    const value = settingsValue(row);
    return (SETTING_SECRETS[String(row.key)] ?? []).some((f) => value?.[f] === REDACTED);
  });
  if (!marked) return rows;

  // The whole table is a handful of rows; no point filtering in SQL.
  const live = await db.execute<{ key: string; value: Record<string, unknown> | null }>(
    sql`SELECT key, value FROM system_settings`,
  );
  const byKey = new Map(live.rows.map((r) => [r.key, r.value ?? {}]));

  return rows.map((row) => {
    const fields = SETTING_SECRETS[String(row.key)];
    const value = fields && settingsValue(row);
    if (!value) return row;

    let out: Record<string, unknown> | null = null;
    for (const field of fields) {
      if (value[field] !== REDACTED) continue;
      out ??= { ...value };
      // No live value (fresh database) → empty, i.e. "not configured".
      const current = byKey.get(String(row.key))?.[field];
      out[field] = typeof current === "string" ? current : "";
    }
    return out ? { ...row, value: out } : row;
  });
}

/** Human labels for the table pickers; anything unlisted shows its table name. */
const LABELS: Record<string, string> = {
  blog_posts: "Blog Beiträge",
  blog_categories: "Blog Kategorien",
  pages: "Seiten (Page Builder)",
  page_sections: "Seiten-Sektionen",
  page_seo: "SEO Einträge",
  page_categories: "Seiten-Kategorien",
  components: "Komponenten-Registry",
  contact_form_templates: "Kontaktformulare",
  contact_requests: "Kontaktanfragen",
  bugs: "Bug Tracker",
  nav_items: "Navigation Items",
  email_templates: "E-Mail Templates",
  system_settings: "System Settings",
  user_profiles: "User-Profile",
  customers: "Kunden",
  customer_contacts: "Kunden-Ansprechpartner",
  events: "Events",
  event_info_fields: "Event-Infofelder",
  event_registrations: "Event-Anmeldungen",
  testimonials: "Testimonials",
  reviews: "Rezensionen",
  legal_pages: "Rechtstexte",
  quizzes: "Quizze",
  quiz_questions: "Quiz-Fragen",
  auth_user: "Benutzer (ohne Passwörter)",
};

// The schema module also exports relations/enums; `is(v, Table)` picks the tables.
// Cast via unknown[] — the union of 50+ literal-typed PgTableWithColumns is not
// assignable to the generic PgTable.
const ALL_TABLES = (Object.values(schema) as unknown[]).filter((v): v is PgTable =>
  is(v, Table),
);

/** Parents before children, so inserts never trip a foreign key. */
function fkOrder(tables: PgTable[]): PgTable[] {
  const byName = new Map(tables.map((t) => [getTableName(t), t]));
  const parents = new Map<string, string[]>();
  for (const table of tables) {
    const name = getTableName(table);
    parents.set(
      name,
      getTableConfig(table)
        .foreignKeys.map((fk) => getTableName(fk.reference().foreignTable))
        // Self-references (nav_items.parent_id) resolve inside a single INSERT
        // statement, because FK triggers fire at end-of-statement.
        .filter((parent) => parent !== name && byName.has(parent)),
    );
  }

  const out: PgTable[] = [];
  const done = new Set<string>();
  const visit = (name: string, stack: string[]) => {
    if (done.has(name)) return;
    if (stack.includes(name)) {
      throw new Error(`FK-Zyklus im Schema: ${[...stack, name].join(" -> ")}`);
    }
    for (const parent of parents.get(name) ?? []) visit(parent, [...stack, name]);
    done.add(name);
    out.push(byName.get(name)!);
  };
  for (const name of byName.keys()) visit(name, []);
  return out;
}

/** Every backed-up table, parents first. */
export const BACKUP_TABLES = fkOrder(
  ALL_TABLES.filter((t) => !EXCLUDED.has(getTableName(t))),
);

const BY_NAME = new Map(BACKUP_TABLES.map((t) => [getTableName(t), t]));

/**
 * The only way the admin UI reaches a table. Returns null for the excluded
 * credential tables and for anything that is not a schema table at all, so a
 * crafted server-action call cannot read auth_account or write arbitrary SQL.
 */
export function resolveExportableTable(tableKey: string): PgTable | null {
  return BY_NAME.get(tableKey) ?? null;
}

/** `{ key, label }` list for the UI pickers, alphabetical by label. */
export const EXPORTABLE_TABLES = BACKUP_TABLES.map((t) => {
  const key = getTableName(t);
  return { key, label: LABELS[key] ?? key };
}).sort((a, b) => a.label.localeCompare(b.label, "de"));

/* ── read ─────────────────────────────────────────────────────────────── */

/**
 * A whole table as snake_case rows — the wire format the files use.
 *
 * Read through `to_jsonb()` rather than db.select(): Postgres renders
 * timestamps at full microsecond precision, while the driver would hand back a
 * JS Date whose toISOString() silently truncates to milliseconds — a backup
 * that cannot reproduce its own timestamps is not a backup.
 *
 * This is the ONLY read path (full backup and single-table export both go
 * through it), so redacting here redacts everywhere.
 */
export async function readTableRows(tableKey: string): Promise<Row[]> {
  if (!resolveExportableTable(tableKey)) {
    throw new Error(`Tabelle "${tableKey}" ist nicht exportierbar.`);
  }
  // Drop GENERATED columns (e.g. the `search_vector` tsvector added by
  // 0001_functions_triggers_search): Postgres refuses to have them written, and
  // they are derived from columns the backup already carries, so exporting them
  // would only make the restore fail. They are also invisible to the Drizzle
  // schema, so writeRows() would reject them as unknown.
  const generated = await db.execute<{ column_name: string }>(
    sql`SELECT column_name FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = ${tableKey}
          AND is_generated = 'ALWAYS'`,
  );
  const drop = generated.rows.map((r) => r.column_name);

  const result = await db.execute<{ row: Row }>(
    sql`SELECT to_jsonb(t) AS row FROM ${sql.identifier(tableKey)} t`,
  );
  const rows = result.rows.map((r) => {
    if (drop.length === 0) return r.row;
    const copy = { ...r.row };
    for (const col of drop) delete copy[col];
    return copy;
  });
  return tableKey === SETTINGS ? rows.map(redactRow) : rows;
}

/**
 * Full backup. Fails loudly if any single table cannot be read — a backup that
 * silently drops a table is the bug this module exists to kill.
 *
 * The whole database is serialised in memory. Fine for a CMS whose
 * biggest table is a 125-row component registry; past ~100 MB use pg_dump.
 */
export async function exportBackup(): Promise<Backup> {
  const out: Backup = {};
  for (const table of BACKUP_TABLES) {
    const key = getTableName(table);
    out[key] = await readTableRows(key);
  }
  return out;
}

/* ── write ────────────────────────────────────────────────────────────── */

function toParam(column: PgColumn, value: unknown): SQL {
  if (value === undefined) return sql`DEFAULT`;
  if (value === null) return sql`NULL`;
  // jsonb wants a JSON *text* parameter; node-pg would otherwise turn a JS array
  // into a Postgres array literal and an object into a bare stringification.
  const param = column.dataType === "json" ? JSON.stringify(value) : value;
  // sql.param(), not sql`${param}` — the bare template splices a JS array into
  // a comma list, which a text[] column rejects as a record.
  return sql`${sql.param(param)}`;
}

/**
 * Insert snake_case rows into `table`, ids and all.
 *
 * `merge` upserts on the primary key instead of plain-inserting — used for the
 * single-table import and for auth_user, so neither can duplicate rows.
 * Unknown columns are a hard error: they mean the file does not match this
 * schema, and quietly dropping them loses data.
 *
 * The `WHERE <table> IS DISTINCT FROM excluded` on the DO UPDATE is what makes
 * a merge reproduce the database instead of touching it: restoring an unchanged
 * row would otherwise fire the `set_updated_at` BEFORE UPDATE trigger, which
 * stamps now() whenever the incoming updated_at equals the stored one — i.e.
 * exactly the no-op case. Skipping the UPDATE skips the trigger.
 *
 * Whole-row comparison needs an equality operator per column. Every
 * column today is a type that has one (jsonb does, `json` does not) — add a
 * `json` column and this throws; compare the updatable columns explicitly then.
 */
async function writeRows(
  tx: Executor,
  table: PgTable,
  rows: Row[],
  merge: boolean,
): Promise<number> {
  if (rows.length === 0) return 0;
  const tableName = getTableName(table);
  const byColumn = new Map(
    Object.values(getTableColumns(table)).map((c) => [c.name, c as PgColumn]),
  );

  const present = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const unknown = present.filter((name) => !byColumn.has(name));
  if (unknown.length > 0) {
    throw new Error(`${tableName}: unbekannte Spalten: ${unknown.join(", ")}`);
  }
  if (present.length === 0) throw new Error(`${tableName}: Zeilen ohne Spalten.`);

  const updatable = present.filter((name) => name !== "id");
  const conflict = !merge
    ? sql``
    : byColumn.has("id") && updatable.length > 0
      ? sql` ON CONFLICT ("id") DO UPDATE SET ${sql.join(
          updatable.map((n) => sql`${sql.identifier(n)} = excluded.${sql.identifier(n)}`),
          sql`, `,
        )}
        WHERE ${sql.identifier(tableName)} IS DISTINCT FROM excluded`
      : sql` ON CONFLICT DO NOTHING`;

  const columns = sql.join(
    present.map((n) => sql.identifier(n)),
    sql`, `,
  );
  // Postgres caps a statement at 65535 bind parameters.
  // A self-referencing table split across chunks could insert a child
  // before its parent — only nav_items self-references, at 20 columns that is
  // 3000 rows per chunk. Sort parents-first here if that ever stops holding.
  const chunkSize = Math.max(1, Math.floor(60000 / present.length));

  for (let i = 0; i < rows.length; i += chunkSize) {
    const values = sql.join(
      rows.slice(i, i + chunkSize).map(
        (row) =>
          sql`(${sql.join(
            present.map((n) => toParam(byColumn.get(n)!, row[n])),
            sql`, `,
          )})`,
      ),
      sql`, `,
    );
    // OVERRIDING SYSTEM VALUE: ~10 tables use GENERATED ALWAYS AS IDENTITY and
    // would otherwise reject the ids that other tables' FKs point at.
    await tx.execute(
      sql`INSERT INTO ${sql.identifier(tableName)} (${columns}) OVERRIDING SYSTEM VALUE VALUES ${values}${conflict}`,
    );
  }
  return rows.length;
}

/** Fast-forward the identity sequence past the ids we just inserted. */
async function resetSequence(tx: Executor, table: PgTable): Promise<void> {
  const id = (getTableColumns(table) as Record<string, PgColumn>).id;
  if (!id || id.dataType !== "number") return;
  const tableName = getTableName(table);
  await tx.execute(
    sql`SELECT setval(s, COALESCE((SELECT MAX(${sql.identifier(id.name)}) FROM ${sql.identifier(tableName)}), 0) + 1, false)
        FROM (SELECT pg_get_serial_sequence(${tableName}, ${id.name}) AS s) q WHERE s IS NOT NULL`,
  );
}

/** Parse + validate a backup payload. Throws with a readable German message. */
export function parseBackup(json: string): Backup {
  let payload: unknown;
  try {
    payload = JSON.parse(json);
  } catch {
    throw new Error("Ungültiges JSON-Format.");
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new Error("Backup muss ein Objekt mit Tabellennamen als Keys sein.");
  }
  const out: Backup = {};
  for (const [key, rows] of Object.entries(payload as Record<string, unknown>)) {
    if (!resolveExportableTable(key)) {
      throw new Error(`Tabelle "${key}" ist nicht wiederherstellbar.`);
    }
    if (!Array.isArray(rows)) throw new Error(`"${key}": erwartet ein Array.`);
    out[key] = rows as Row[];
  }
  if (Object.keys(out).length === 0) throw new Error("Backup enthält keine Tabellen.");
  return out;
}

/**
 * Restore a backup: truncate + reinsert, in one transaction. Either the whole
 * file lands or nothing does. Idempotent — restoring twice gives the same DB.
 *
 * Only tables present in the payload are touched. TRUNCATE without CASCADE is
 * deliberate: if the payload omits a table that references one it does contain,
 * Postgres refuses the whole restore instead of quietly orphaning rows.
 */
export async function restoreBackup(backup: Backup): Promise<Record<string, number>> {
  const order = new Map(BACKUP_TABLES.map((t, i) => [getTableName(t), i]));
  const tables = Object.keys(backup).sort((a, b) => order.get(a)! - order.get(b)!);
  const truncate = tables.filter((key) => key !== AUTH_USER);
  const counts: Record<string, number> = {};

  // Before the TRUNCATE below wipes the live secrets this needs to read.
  const rowsFor =
    backup[SETTINGS] === undefined
      ? backup
      : { ...backup, [SETTINGS]: await unredactSettings(backup[SETTINGS]) };

  await db.transaction(async (tx) => {
    if (truncate.length > 0) {
      await tx.execute(
        sql`TRUNCATE TABLE ${sql.join(
          truncate.map((t) => sql.identifier(t)),
          sql`, `,
        )}`,
      );
    }
    for (const key of tables) {
      const table = resolveExportableTable(key)!;
      counts[key] = await writeRows(tx, table, rowsFor[key], key === AUTH_USER);
    }
    for (const key of tables) await resetSequence(tx, resolveExportableTable(key)!);
  });

  return counts;
}

/**
 * Single-table import: upsert on the primary key inside a transaction. Rows
 * that are not in the file are left alone (this is a merge, not a restore), and
 * re-importing the same file changes nothing.
 */
export async function upsertTableRows(tableKey: string, rows: Row[]): Promise<number> {
  const table = resolveExportableTable(tableKey);
  if (!table) throw new Error(`Tabelle "${tableKey}" ist nicht importierbar.`);
  const payload = tableKey === SETTINGS ? await unredactSettings(rows) : rows;
  return db.transaction(async (tx) => {
    const count = await writeRows(tx, table, payload, true);
    await resetSequence(tx, table);
    return count;
  });
}

/* ── file formats ─────────────────────────────────────────────────────── */

export function csvEscape(value: string): string {
  if (value.includes(",") || value.includes('"') || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function sqlEscape(value: string): string {
  return value.replace(/'/g, "''");
}

export function csvValue(val: unknown): string {
  if (val === null || val === undefined) return "";
  if (typeof val === "object") return csvEscape(JSON.stringify(val));
  return csvEscape(String(val));
}

export function sqlValue(val: unknown): string {
  if (val === null || val === undefined) return "NULL";
  if (typeof val === "number" || typeof val === "boolean") return String(val);
  if (typeof val === "object") return `'${sqlEscape(JSON.stringify(val))}'`;
  return `'${sqlEscape(String(val))}'`;
}

/** `INSERT` statements with ids preserved — restorable with psql. */
export function toSqlStatements(tableKey: string, rows: Row[]): string[] {
  if (rows.length === 0) return [];
  const keys = Object.keys(rows[0]);
  const columns = keys.map((k) => `"${k}"`).join(", ");
  return rows.map(
    (row) =>
      `INSERT INTO "${tableKey}" (${columns}) OVERRIDING SYSTEM VALUE VALUES (${keys
        .map((k) => sqlValue(row[k]))
        .join(", ")});`,
  );
}

export function toCsv(rows: Row[]): string {
  if (rows.length === 0) return "";
  const keys = Object.keys(rows[0]);
  return [
    keys.map(csvEscape).join(","),
    ...rows.map((row) => keys.map((k) => csvValue(row[k])).join(",")),
  ].join("\n");
}
