// ---------------------------------------------------------------------------
// Regression check for the backup/restore behind /admin/settings/data.
//
//   npm run check:data-roundtrip
//
// Runs the REAL code path (lib/data/backup.ts) against the dev database and
// asserts what actually matters for a backup:
//
//   1. the backup covers every table in lib/db/schema except the three
//      better-auth credential tables — a new table cannot silently fall out,
//   2. credential tables stay unreachable through resolveExportableTable(),
//   3. export -> restore leaves every table byte-identical (row count AND a
//      content checksum over the full row text, ids included),
//   4. restoring the SAME backup a second time changes nothing (idempotence),
//   5. a broken payload rolls back completely (no half-written database).
//
// It restores exactly what it exported, so the database ends where it started —
// but it does TRUNCATE along the way. Dev database only.
// ---------------------------------------------------------------------------
import assert from "node:assert";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

async function main() {
  const { db } = await import("../lib/db/client");
  const { sql, getTableName, is, Table } = await import("drizzle-orm");
  const { BACKUP_TABLES, REDACTED, exportBackup, resolveExportableTable, restoreBackup } =
    await import("../lib/data/backup");
  const schema = await import("../lib/db/schema");

  const names = BACKUP_TABLES.map(getTableName);

  /* 1 — coverage is derived from the schema, not hand-maintained. */
  const inSchema = (Object.values(schema) as unknown[])
    .filter((v) => is(v, Table))
    .map((t) => getTableName(t as never));
  const excluded = ["auth_account", "auth_session", "auth_verification"];
  const missing = inSchema.filter((n) => !names.includes(n) && !excluded.includes(n));
  assert.deepStrictEqual(missing, [], `tables missing from backups: ${missing}`);
  assert.ok(names.includes("auth_user"), "auth_user must be backed up (FK targets)");
  console.log(`ok coverage: ${names.length}/${inSchema.length} schema tables backed up`);

  /* 2 — credentials are not reachable. */
  for (const denied of [...excluded, "pg_class", "pages; drop table x"]) {
    assert.strictEqual(resolveExportableTable(denied), null, `${denied} must NOT resolve`);
  }
  console.log(`ok credentials unreachable: ${excluded.join(", ")}`);

  /** count + md5 over the full text of every row — catches any changed value. */
  async function fingerprint(): Promise<Record<string, string>> {
    const out: Record<string, string> = {};
    for (const name of names) {
      const res = await db.execute(
        sql`SELECT count(*)::int AS n, md5(coalesce(string_agg(x, '|' ORDER BY x), '')) AS h
            FROM (SELECT t::text AS x FROM ${sql.identifier(name)} t) s`,
      );
      const row = (res as unknown as { rows: { n: number; h: string }[] }).rows[0];
      out[name] = `${row.n}:${row.h}`;
    }
    return out;
  }

  function diff(a: Record<string, string>, b: Record<string, string>): string[] {
    return names.filter((n) => a[n] !== b[n]).map((n) => `${n}: ${a[n]} -> ${b[n]}`);
  }

  const before = await fingerprint();
  const populated = names.filter((n) => !before[n].startsWith("0:"));
  assert.ok(populated.length > 5, "database looks empty — run db:setup first");

  const backup = await exportBackup();
  assert.deepStrictEqual(
    Object.keys(backup).sort(),
    [...names].sort(),
    "export must contain every backup table",
  );
  const bytes = JSON.stringify(backup).length;

  /* 3 — restore reproduces the database exactly. */
  const counts = await restoreBackup(backup);
  const afterFirst = await fingerprint();
  assert.deepStrictEqual(
    diff(before, afterFirst),
    [],
    "restore changed the database — it must reproduce it exactly",
  );
  const rows = Object.values(counts).reduce((a, b) => a + b, 0);
  console.log(`ok restore: ${rows} rows / ${names.length} tables identical (${bytes} B)`);

  /* 4 — and again, unchanged. */
  await restoreBackup(backup);
  assert.deepStrictEqual(
    diff(before, await fingerprint()),
    [],
    "second restore changed the database — not idempotent",
  );
  console.log("ok idempotent: second restore is a no-op");

  /* 5 — a bad payload must roll the whole thing back. */
  const poisoned = structuredClone(backup);
  const victim = populated.find((n) => n !== "auth_user")!;
  poisoned[victim] = [{ ...poisoned[victim][0], definitely_not_a_column: 1 }];
  await assert.rejects(() => restoreBackup(poisoned), /definitely_not_a_column/);
  assert.deepStrictEqual(
    diff(before, await fingerprint()),
    [],
    "failed restore left the database half-written",
  );
  console.log(`ok atomic: rejected payload (${victim}) rolled back cleanly`);

  /* Sequences must be past the restored ids, or the next insert collides. */
  const serial = await db.execute<{ table_name: string }>(
    sql`SELECT table_name FROM information_schema.columns
        WHERE table_schema = 'public' AND column_name = 'id'
          AND (is_identity = 'YES' OR column_default LIKE 'nextval%')`,
  );
  let sequences = 0;
  for (const { table_name: name } of serial.rows) {
    if (!populated.includes(name)) continue;
    // nextval() is the honest test: it is the id the next INSERT would use.
    // It burns one value — harmless, and the fingerprints are already asserted.
    const res = await db.execute<{ maxid: string; nextid: string }>(
      sql`SELECT (SELECT max(id) FROM ${sql.identifier(name)})::bigint AS maxid,
                 nextval(pg_get_serial_sequence(${name}, 'id')) AS nextid`,
    );
    const row = res.rows[0];
    assert.ok(
      Number(row.nextid) > Number(row.maxid),
      `${name}: next id ${row.nextid} would collide with max id ${row.maxid}`,
    );
    sequences += 1;
  }
  console.log(`ok sequences: ${sequences} past every restored id`);

  /* 6 — a live credential never lands in the file, and a restore keeps it. */
  const MARKER = `marker-${Date.now()}`;
  const original = (
    await db.execute<{ value: unknown; ts: string }>(
      sql`SELECT value, updated_at::text AS ts FROM system_settings WHERE key = 'smtp'`,
    )
  ).rows[0];

  await db.execute(
    sql`INSERT INTO system_settings (key, value) VALUES ('smtp', ${sql.param(
      JSON.stringify({ ...((original?.value as object) ?? {}), password: MARKER }),
    )}::jsonb)
        ON CONFLICT (key) DO UPDATE SET value = excluded.value`,
  );

  const withSecret = await exportBackup();
  assert.ok(
    !JSON.stringify(withSecret).includes(MARKER),
    "export leaked a live credential — it must be redacted",
  );
  const smtpRow = withSecret.system_settings.find((r) => r.key === "smtp");
  assert.strictEqual(
    (smtpRow?.value as Record<string, unknown>)?.password,
    REDACTED,
    "smtp password must export as the redaction marker",
  );

  await restoreBackup(withSecret);
  const live = (
    await db.execute<{ p: string | null }>(
      sql`SELECT value->>'password' AS p FROM system_settings WHERE key = 'smtp'`,
    )
  ).rows[0];
  assert.strictEqual(live.p, MARKER, "restore overwrote the live SMTP password");
  console.log("ok secrets: redacted on export, live value survives the restore");

  // Put the row back byte-for-byte (updated_at included) so this check leaves
  // no trace — the fingerprint assertion below is what proves it.
  await db.execute(
    original
      ? sql`UPDATE system_settings SET value = ${sql.param(
          JSON.stringify(original.value),
        )}::jsonb, updated_at = ${sql.param(original.ts)}::timestamptz WHERE key = 'smtp'`
      : sql`DELETE FROM system_settings WHERE key = 'smtp'`,
  );
  assert.deepStrictEqual(
    diff(before, await fingerprint()),
    [],
    "the secret check did not restore the database it borrowed",
  );

  console.log(`ALL OK (${names.length} tables, ${populated.length} populated)`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
