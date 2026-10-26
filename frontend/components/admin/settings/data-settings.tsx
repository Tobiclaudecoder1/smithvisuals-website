"use client";

import type React from "react";
import { useRef, useState, useTransition } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  Loader2,
  Upload,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";

/* ─── helpers ─── */

function triggerDownload(data: string, filename: string, mime: string) {
  const blob = new Blob([data], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Simple CSV to JSON converter */
function csvToJson(csv: string): Record<string, string>[] {
  const lines = csv.split("\n").filter((l) => l.trim());
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      obj[h] = values[i] ?? "";
    });
    return obj;
  });
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else {
      if (char === '"') {
        inQuotes = true;
      } else if (char === ",") {
        result.push(current);
        current = "";
      } else {
        current += char;
      }
    }
  }
  result.push(current);
  return result;
}

/* ─── Data Section ─── */

type ExportableTable = { key: string; label: string };

export function DataSection({
  tables,
  exportTable,
  importData,
  exportAll,
  importAll,
}: {
  tables: ExportableTable[];
  exportTable: (
    tableKey: string,
    format: "json" | "csv" | "sql",
  ) => Promise<{ data: string; error: string | null }>;
  importData: (
    tableKey: string,
    jsonData: string,
  ) => Promise<{ count: number; error: string | null }>;
  exportAll: (
    format: "json" | "csv" | "sql",
  ) => Promise<{ data: string; error: string | null }>;
  importAll: (
    jsonData: string,
  ) => Promise<{ counts: Record<string, number>; error: string | null }>;
}) {
  const [isPending, startTransition] = useTransition();
  const [exportResult, setExportResult] = useState<string | null>(null);
  const [importResult, setImportResult] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [selectedTable, setSelectedTable] = useState(tables[0]?.key ?? "");
  const [importTable, setImportTable] = useState(tables[0]?.key ?? "");
  const [importText, setImportText] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  function handleExport(format: "json" | "csv" | "sql") {
    setExportResult(null);
    startTransition(async () => {
      const result = await exportTable(selectedTable, format);
      if (result.error) {
        setExportResult(null);
        alert(result.error);
        return;
      }

      const ext = format === "json" ? "json" : format === "csv" ? "csv" : "sql";
      const mime =
        format === "json"
          ? "application/json"
          : format === "csv"
            ? "text/csv"
            : "text/plain";
      triggerDownload(result.data, `${selectedTable}_export_${new Date().toISOString().slice(0, 10)}.${ext}`, mime);
      setExportResult(
        `${selectedTable}.${ext} exportiert (${new Date().toLocaleTimeString("de-DE")})`,
      );
    });
  }

  function handleImport() {
    if (!importText.trim()) return;
    setImportResult(null);
    startTransition(async () => {
      const result = await importData(importTable, importText.trim());
      if (result.error) {
        setImportResult({ ok: false, message: result.error });
      } else {
        setImportResult({
          ok: true,
          message: `${result.count} Zeilen importiert (Upsert).`,
        });
        setImportText("");
      }
    });
  }

  function handleExportAll(format: "json" | "csv" | "sql") {
    setExportResult(null);
    startTransition(async () => {
      const result = await exportAll(format);
      if (result.error) {
        alert(result.error);
        return;
      }
      const ext = format;
      const mime =
        format === "json"
          ? "application/json"
          : format === "csv"
            ? "text/csv"
            : "text/plain";
      triggerDownload(result.data, `backup_${new Date().toISOString().slice(0, 10)}.${ext}`, mime);
      setExportResult(`Backup als ${ext.toUpperCase()} (${new Date().toLocaleTimeString("de-DE")})`);
    });
  }

  function handleImportAll() {
    if (!importText.trim()) return;
    setImportResult(null);
    startTransition(async () => {
      const result = await importAll(importText.trim());
      if (result.error) {
        setImportResult({ ok: false, message: result.error });
      } else {
        const total = Object.values(result.counts).reduce((a, b) => a + b, 0);
        const details = Object.entries(result.counts)
          .map(([k, v]) => `${k}: ${v}`)
          .join(", ");
        setImportResult({
          ok: true,
          message: `Wiederhergestellt: ${total} Zeilen in ${Object.keys(result.counts).length} Tabellen (${details})`,
        });
        setImportText("");
      }
    });
  }

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const text = ev.target?.result;
      if (typeof text === "string") {
        if (file.name.endsWith(".csv")) {
          try {
            const jsonData = csvToJson(text);
            setImportText(JSON.stringify(jsonData, null, 2));
          } catch {
            setImportText(text);
          }
        } else {
          setImportText(text);
        }
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Database className="h-5 w-5" />
          Daten Export & Import
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-3">
          <h3 className="text-sm font-medium">Backup (Komplett-Export)</h3>
          <p className="text-xs text-muted-foreground">
            Alle {tables.length} Tabellen inklusive IDs — mit &bdquo;Backup einspielen&ldquo;
            unten wiederherstellbar.{" "}
            <strong>Ohne Passwörter und Sessions:</strong> Benutzerkonten werden zwar
            gesichert, nach einer Wiederherstellung in eine leere Datenbank kann sich aber
            niemand einloggen, bis ein Admin per{" "}
            <code>tsx scripts/create-admin.ts</code> angelegt und die übrigen Passwörter
            zurückgesetzt wurden.
          </p>
          <p className="text-xs text-muted-foreground">
            <strong>Ohne Zugangsdaten:</strong> SMTP-Passwort, Stripe Secret- und
            Webhook-Key, AI- und API-Schlüssel stehen in der Datei als{" "}
            <code>__REDACTED__</code>. Beim Einspielen bleiben die in dieser Installation
            hinterlegten Zugangsdaten erhalten — E-Mail und Zahlungen laufen also weiter.
            In einer leeren Datenbank bleiben diese Felder leer und müssen unter
            Einstellungen neu gesetzt werden.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => handleExportAll("json")}
              disabled={isPending}
            >
              <Download className="mr-1 h-3 w-3" />
              Backup (JSON)
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleExportAll("csv")}
              disabled={isPending}
            >
              <Download className="mr-1 h-3 w-3" />
              Alles als CSV
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleExportAll("sql")}
              disabled={isPending}
            >
              <Download className="mr-1 h-3 w-3" />
              Alles als SQL
            </Button>
            {isPending && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </div>
          {exportResult && (
            <p className="flex items-center gap-1 text-xs text-green-400">
              <CheckCircle2 className="h-3 w-3" /> {exportResult}
            </p>
          )}
        </div>

        <div className="border-t border-border pt-4 space-y-3">
          <h3 className="text-sm font-medium">Einzelner Export</h3>
          <p className="text-xs text-muted-foreground">
            Tabelle auswählen und als JSON, CSV oder SQL exportieren.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={selectedTable}
              onChange={(e) => setSelectedTable(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm focus:outline-hidden focus:ring-1 focus:ring-ring"
            >
              {tables.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleExport("json")}
                disabled={isPending}
              >
                <Download className="mr-1 h-3 w-3" />
                JSON
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleExport("csv")}
                disabled={isPending}
              >
                <Download className="mr-1 h-3 w-3" />
                CSV
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleExport("sql")}
                disabled={isPending}
              >
                <Download className="mr-1 h-3 w-3" />
                SQL
              </Button>
            </div>
            {isPending && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          </div>
          {exportResult && (
            <p className="flex items-center gap-1 text-xs text-green-400">
              <CheckCircle2 className="h-3 w-3" /> {exportResult}
            </p>
          )}
        </div>

        <div className="border-t border-border pt-4 space-y-3">
          <h3 className="text-sm font-medium">Import</h3>
          <p className="text-xs text-muted-foreground">
            <strong>In Tabelle importieren</strong> erwartet ein JSON-Array und mischt die
            Zeilen in die gewählte Tabelle (Upsert über <code>id</code>) — vorhandene
            Zeilen werden aktualisiert, nichts wird gelöscht.
          </p>
          <p className="text-xs text-muted-foreground">
            <strong className="text-red-400">Backup einspielen</strong> erwartet ein
            Komplett-Backup (Objekt mit Tabellennamen als Keys) und{" "}
            <strong className="text-red-400">
              überschreibt alle darin enthaltenen Tabellen vollständig
            </strong>
            . Läuft in einer Transaktion: entweder alles oder nichts. Zweimal einspielen
            ändert nichts mehr.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={importTable}
              onChange={(e) => setImportTable(e.target.value)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm focus:outline-hidden focus:ring-1 focus:ring-ring"
            >
              {tables.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.csv"
              onChange={handleFileUpload}
              className="hidden"
            />
            <Button
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="mr-1 h-3 w-3" />
              Datei laden
            </Button>
          </div>
          <Textarea
            value={importText}
            onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) =>
              setImportText(e.target.value)
            }
            className="min-h-[120px] font-mono text-xs"
            placeholder='[{"title": "...", "slug": "..."}] oder {"blog_posts": [...], "pages": [...]}'
          />
          <div className="flex flex-wrap items-center gap-3">
            <Button
              size="sm"
              onClick={handleImport}
              disabled={isPending || !importText.trim()}
            >
              {isPending ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-1 h-4 w-4" />
              )}
              In Tabelle importieren
            </Button>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => {
                if (
                  confirm(
                    "Backup einspielen: alle im Backup enthaltenen Tabellen werden geleert und neu geschrieben. Fortfahren?",
                  )
                )
                  handleImportAll();
              }}
              disabled={isPending || !importText.trim()}
            >
              {isPending ? (
                <Loader2 className="mr-1 h-4 w-4 animate-spin" />
              ) : (
                <Upload className="mr-1 h-4 w-4" />
              )}
              Backup einspielen
            </Button>
            {importResult && (
              <span
                className={cn(
                  "flex items-center gap-1 text-sm",
                  importResult.ok ? "text-green-400" : "text-red-400",
                )}
              >
                {importResult.ok ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <AlertTriangle className="h-4 w-4" />
                )}
                {importResult.message}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
