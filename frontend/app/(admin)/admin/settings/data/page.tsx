import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import SettingsPageHeader from "@/components/admin/settings/settings-page-header";
import { Database } from "lucide-react";
import { DataSection } from "@/components/admin/settings/data-settings";
import {
  EXPORTABLE_TABLES,
  exportBackup,
  parseBackup,
  readTableRows,
  restoreBackup,
  toCsv,
  toSqlStatements,
  upsertTableRows,
  type Row,
} from "@/lib/data/backup";
import { revalidatePath, unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "Daten | Admin" };

// ---------------------------------------------------------------------------
// AUTHZ: every action re-checks requireAdminAccess() — they are reachable as
// server actions independently of the (admin) layout gate — and every table is
// resolved through lib/data/backup, which never hands out auth_account,
// auth_session or auth_verification. See that file for what a backup contains
// and why a restore does not carry credentials.
// ---------------------------------------------------------------------------

function message(err: unknown, fallback: string): string {
  return err instanceof Error ? err.message : fallback;
}

export default function SettingsDataPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Lade Daten-Management..." animation="spinner" />
        </div>
      }
    >
      <SettingsDataContent />
    </Suspense>
  );
}

async function SettingsDataContent() {
  noStore();

  async function exportTable(
    tableKey: string,
    format: "json" | "csv" | "sql",
  ): Promise<{ data: string; error: string | null }> {
    "use server";
    await requireAdminAccess();

    let data: Row[];
    try {
      data = await readTableRows(tableKey);
    } catch (err) {
      console.error(`[settings/data] export ${tableKey} failed:`, err);
      return { data: "", error: message(err, "Export fehlgeschlagen.") };
    }
    if (data.length === 0) return { data: "", error: "Keine Daten vorhanden." };

    if (format === "json") return { data: JSON.stringify(data, null, 2), error: null };
    if (format === "csv") return { data: toCsv(data), error: null };
    return {
      data: `-- Export: ${tableKey}\n-- ${new Date().toISOString()}\n\n${toSqlStatements(
        tableKey,
        data,
      ).join("\n")}`,
      error: null,
    };
  }

  /** Merge (upsert on id) into one table — never duplicates, never deletes. */
  async function importData(
    tableKey: string,
    jsonData: string,
  ): Promise<{ count: number; error: string | null }> {
    "use server";
    await requireAdminAccess();

    let rows: unknown;
    try {
      rows = JSON.parse(jsonData);
    } catch {
      return { count: 0, error: "Ungültiges JSON-Format." };
    }
    if (!Array.isArray(rows)) return { count: 0, error: "Daten müssen ein JSON-Array sein." };
    if (rows.length === 0) return { count: 0, error: "Keine Daten zum Import." };

    try {
      const count = await upsertTableRows(tableKey, rows as Row[]);
      revalidatePath("/", "layout");
      return { count, error: null };
    } catch (err) {
      console.error(`[settings/data] import ${tableKey} failed:`, err);
      return { count: 0, error: message(err, "Import fehlgeschlagen.") };
    }
  }

  async function exportAll(
    format: "json" | "csv" | "sql",
  ): Promise<{ data: string; error: string | null }> {
    "use server";
    await requireAdminAccess();

    let backup: Record<string, Row[]>;
    try {
      backup = await exportBackup();
    } catch (err) {
      console.error("[settings/data] exportAll failed:", err);
      return { data: "", error: message(err, "Export fehlgeschlagen.") };
    }

    if (format === "json") return { data: JSON.stringify(backup, null, 2), error: null };

    if (format === "sql") {
      const lines = [`-- Komplett-Export`, `-- ${new Date().toISOString()}`, ""];
      for (const [tableKey, rows] of Object.entries(backup)) {
        if (rows.length === 0) continue;
        lines.push(
          `-- Table: ${tableKey} (${rows.length} rows)`,
          ...toSqlStatements(tableKey, rows),
          "",
        );
      }
      return { data: lines.join("\n"), error: null };
    }

    const sections = Object.entries(backup)
      .filter(([, rows]) => rows.length > 0)
      .map(([tableKey, rows]) => `# ${tableKey}\n${toCsv(rows)}`);
    return { data: sections.join("\n\n"), error: null };
  }

  /** Full restore: truncate + reinsert in one transaction. Idempotent. */
  async function importAll(
    jsonData: string,
  ): Promise<{ counts: Record<string, number>; error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      const counts = await restoreBackup(parseBackup(jsonData));
      revalidatePath("/", "layout");
      return { counts, error: null };
    } catch (err) {
      console.error("[settings/data] importAll failed:", err);
      return { counts: {}, error: message(err, "Wiederherstellung fehlgeschlagen.") };
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 space-y-6">
      <SettingsPageHeader
        title="Daten"
        description="Datenbank sichern und wiederherstellen, einzelne Tabellen exportieren."
        icon={<Database className="h-5 w-5" />}
      />
      <DataSection
        tables={EXPORTABLE_TABLES}
        exportTable={exportTable}
        importData={importData}
        exportAll={exportAll}
        importAll={importAll}
      />
    </main>
  );
}
