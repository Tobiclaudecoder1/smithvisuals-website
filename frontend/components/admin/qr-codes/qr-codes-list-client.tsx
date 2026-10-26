"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  buildQrPdf,
  buildZip,
  downloadBlob,
  qrToBlob,
  safeFilename,
  type QrPdfItem,
  type QrRenderOptions,
} from "@/lib/qr-codes/export";
import type { QrCodeWithStats } from "@/lib/qr-codes/types";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  BarChart3,
  Check,
  Copy,
  ExternalLink,
  FileArchive,
  FileText,
  Layers,
  Megaphone,
  Pencil,
  Plus,
  Power,
  QrCode as QrCodeIcon,
  Search,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import QrPreview from "./qr-preview";

type ActionResult = { error: string | null };

type QrCodesListClientProps = {
  codes: QrCodeWithStats[];
  origin: string;
  deleteAction: (id: string) => Promise<ActionResult>;
  toggleAction: (id: string, isActive: boolean) => Promise<ActionResult>;
};

function formatDateTime(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function QrCodesListClient({
  codes,
  origin,
  deleteAction,
  toggleAction,
}: QrCodesListClientProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [downloading, setDownloading] = useState<"zip" | "pdf" | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return codes;
    return codes.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.target_url.toLowerCase().includes(q) ||
        (c.campaign?.toLowerCase().includes(q) ?? false),
    );
  }, [codes, search]);

  const totalScans = useMemo(() => codes.reduce((sum, c) => sum + c.scan_count, 0), [codes]);

  function handleToggle(id: string, next: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await toggleAction(id, next);
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  function handleDelete(id: string) {
    setError(null);
    startTransition(async () => {
      const res = await deleteAction(id);
      if (res.error) setError(res.error);
      else {
        setDeleteId(null);
        router.refresh();
      }
    });
  }

  function copyRedirect(id: string, slug: string) {
    navigator.clipboard.writeText(`${origin}/q/${slug}`).then(() => {
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    });
  }

  function toggleSelected(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((c) => selected.has(c.id));

  function toggleSelectAll() {
    setSelected((prev) => {
      if (filtered.every((c) => prev.has(c.id))) {
        const next = new Set(prev);
        filtered.forEach((c) => next.delete(c.id));
        return next;
      }
      const next = new Set(prev);
      filtered.forEach((c) => next.add(c.id));
      return next;
    });
  }

  function optsFor(code: QrCodeWithStats): QrRenderOptions {
    return {
      value: `${origin}/q/${code.slug}`,
      fgColor: code.fg_color,
      bgColor: code.bg_color,
      margin: code.margin,
      errorCorrection: code.error_correction,
    };
  }

  /** Selected codes, or all currently-filtered codes when nothing is checked. */
  function downloadTargets(): QrCodeWithStats[] {
    const chosen = filtered.filter((c) => selected.has(c.id));
    return chosen.length > 0 ? chosen : filtered;
  }

  async function downloadPdf() {
    const targets = downloadTargets();
    if (targets.length === 0) return;
    setError(null);
    setDownloading("pdf");
    try {
      const items: QrPdfItem[] = targets.map((c) => ({ opts: optsFor(c), title: c.title }));
      downloadBlob(buildQrPdf(items), "qr-codes-bogen.pdf");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "PDF-Erstellung fehlgeschlagen");
    } finally {
      setDownloading(null);
    }
  }

  async function downloadZip() {
    const targets = downloadTargets();
    if (targets.length === 0) return;
    setError(null);
    setDownloading("zip");
    try {
      const files = await Promise.all(
        targets.map(async (c) => ({
          name: `${safeFilename(c.title)}-${c.slug}.png`,
          data: new Uint8Array(await (await qrToBlob(optsFor(c), "png")).arrayBuffer()),
        })),
      );
      downloadBlob(buildZip(files), "qr-codes.zip");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "ZIP-Erstellung fehlgeschlagen");
    } finally {
      setDownloading(null);
    }
  }

  const selectedCount = filtered.filter((c) => selected.has(c.id)).length;
  const downloadLabel = selectedCount > 0 ? `${selectedCount} ausgewählt` : "alle";

  return (
    <div className="space-y-5">
      {error && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button className="ml-auto" onClick={() => setError(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Suchen nach Titel, Slug, Ziel oder Kampagne…"
            className="pl-9"
          />
        </div>
        <p className="text-sm text-muted-foreground">
          {codes.length} Codes · {totalScans} Scans
        </p>
        <Button asChild variant="outline">
          <Link href="/admin/qr-codes/batch">
            <Layers className="mr-1.5 h-4 w-4" /> Batch
          </Link>
        </Button>
        <Button asChild>
          <Link href="/admin/qr-codes/new">
            <Plus className="mr-1.5 h-4 w-4" /> Neuer QR-Code
          </Link>
        </Button>
      </div>

      {/* Download / selection bar */}
      {filtered.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-border bg-card/50 px-3 py-2">
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Checkbox checked={allFilteredSelected} onCheckedChange={toggleSelectAll} />
            Alle auswählen
          </label>
          {selectedCount > 0 && (
            <button
              className="text-xs text-muted-foreground hover:text-foreground"
              onClick={() => setSelected(new Set())}
            >
              Auswahl aufheben
            </button>
          )}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Download ({downloadLabel}):</span>
            <Button
              variant="outline"
              size="sm"
              onClick={downloadPdf}
              disabled={downloading !== null}
            >
              {downloading === "pdf" ? (
                <span className="mr-1.5 h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <FileText className="mr-1.5 h-3.5 w-3.5" />
              )}
              PDF-Bogen
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={downloadZip}
              disabled={downloading !== null}
            >
              {downloading === "zip" ? (
                <span className="mr-1.5 h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : (
                <FileArchive className="mr-1.5 h-3.5 w-3.5" />
              )}
              ZIP (PNG)
            </Button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-card/50 p-12 text-center">
          <QrCodeIcon className="mx-auto h-10 w-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            {codes.length === 0
              ? "Noch keine QR-Codes. Erstelle deinen ersten Code."
              : "Keine Treffer für die Suche."}
          </p>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((code) => (
            <li
              key={code.id}
              className={cn(
                "flex flex-col gap-4 rounded-md border bg-card p-4 transition-colors",
                selected.has(code.id) ? "border-primary ring-1 ring-primary" : "border-border",
              )}
            >
              <div className="flex gap-4">
                <div className="shrink-0">
                  <QrPreview
                    value={`${origin}/q/${code.slug}`}
                    fgColor={code.fg_color}
                    bgColor={code.bg_color}
                    margin={code.margin}
                    errorCorrection={code.error_correction}
                    hideDownloads
                    size={88}
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <Checkbox
                        checked={selected.has(code.id)}
                        onCheckedChange={() => toggleSelected(code.id)}
                        aria-label={`${code.title} auswählen`}
                      />
                      <h3 className="truncate font-semibold">{code.title}</h3>
                    </div>
                    <Badge variant={code.is_active ? "default" : "secondary"}>
                      {code.is_active ? "Aktiv" : "Inaktiv"}
                    </Badge>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyRedirect(code.id, code.slug)}
                    className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {copiedId === code.id ? (
                      <Check className="h-3 w-3 text-green-500" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    /q/{code.slug}
                  </button>
                  <a
                    href={code.target_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 truncate text-xs text-primary hover:underline"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" />
                    <span className="truncate">{code.target_url}</span>
                  </a>
                  {code.campaign && (
                    <span className="inline-flex max-w-full items-center gap-1 rounded-full bg-accent/10 px-2 py-0.5 font-mono text-[11px] text-accent">
                      <Megaphone className="h-3 w-3 shrink-0" />
                      <span className="truncate">{code.campaign}</span>
                    </span>
                  )}
                  <div className="flex gap-3 pt-1 text-xs text-muted-foreground">
                    <span className="font-medium text-foreground">{code.scan_count}</span> Scans
                    <span>·</span>
                    <span>Zuletzt: {formatDateTime(code.last_scanned_at)}</span>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <Button asChild variant="outline" size="sm">
                  <Link href={`/admin/qr-codes/${code.id}`}>
                    <Pencil className="mr-1 h-3.5 w-3.5" /> Bearbeiten
                  </Link>
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/admin/qr-codes/${code.id}/analytics`}>
                    <BarChart3 className="mr-1 h-3.5 w-3.5" /> Statistik
                  </Link>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleToggle(code.id, !code.is_active)}
                  disabled={isPending}
                  title={code.is_active ? "Deaktivieren" : "Aktivieren"}
                >
                  <Power className={cn("h-3.5 w-3.5", code.is_active && "text-green-500")} />
                </Button>

                {deleteId === code.id ? (
                  <div className="ml-auto flex items-center gap-1">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(code.id)}
                      disabled={isPending}
                    >
                      Löschen
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteId(null)}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto text-destructive hover:text-destructive"
                    onClick={() => setDeleteId(code.id)}
                    disabled={isPending}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
