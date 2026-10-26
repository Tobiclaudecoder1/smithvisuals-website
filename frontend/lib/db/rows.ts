import { getTableColumns, type Table } from "drizzle-orm";

/**
 * supabase-js handed callers snake_case keys and ISO-string timestamps.
 * Drizzle hands back camelCase keys and `Date` objects. Every caller in this
 * repo still expects the supabase shape, so repositories normalise on the way
 * out with `toRow`/`toRows` and on the way in with `toCols`.
 *
 * Generic key-walk instead of per-table field maps. If a table ever
 * needs a column name that isn't a plain snake_case/camelCase pair, give that
 * repository an explicit `db.select({...})` projection instead.
 */
export function toRow<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row)) {
    out[k.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`)] = v instanceof Date ? v.toISOString() : v;
  }
  return out as T;
}

export function toRows<T>(rows: Record<string, unknown>[]): T[] {
  return rows.map((r) => toRow<T>(r));
}

/**
 * Inverse of `toRow` for insert/update payloads: snake_case -> camelCase,
 * ISO strings -> `Date` for timestamp columns (drizzle rejects strings there).
 * Keys that aren't columns of `table` are dropped, weil drizzle bei einem
 * unbekannten Key in `.set()` wirft.
 *
 * Achtung, das ist ein stiller Filter: ein Tippfehler im Payload verschwindet
 * hier genauso lautlos wie ein Alt-Feld — validiert und dann kommentarlos
 * weggeworfen. Wer hier etwas vermisst, prüft zuerst, ob die Spalte in
 * `lib/db/schema/` überhaupt existiert.
 */
export function toCols(table: Table, input: Record<string, unknown>): Record<string, unknown> {
  const cols = getTableColumns(table) as Record<string, { dataType: string } | undefined>;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (v === undefined) continue;
    const key = k.replace(/_([a-z0-9])/g, (_, c: string) => c.toUpperCase());
    const col = cols[key];
    if (!col) continue;
    out[key] = col.dataType === "date" && typeof v === "string" ? new Date(v) : v;
  }
  return out;
}
