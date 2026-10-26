"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  buildQrPdf,
  buildZip,
  downloadBlob,
  qrToBlob,
  safeFilename,
  type QrPdfItem,
} from "@/lib/qr-codes/export";
import { slugify } from "@/lib/qr-codes/slug";
import {
  QR_ERROR_CORRECTION_LABELS,
  QR_ERROR_CORRECTION_LEVELS,
  type QrCodeCreateInput,
  type QrCodeRow,
  type QrErrorCorrection,
} from "@/lib/qr-codes/types";
import {
  AlertTriangle,
  CheckCircle2,
  FileText,
  FileArchive,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState, useTransition } from "react";

export type BatchResult = {
  created: QrCodeRow[];
  errors: { index: number; title: string; message: string }[];
};

type QrBatchClientProps = {
  origin: string;
  /** Already-used campaign names for the autocomplete datalist (optional). */
  campaignOptions?: string[];
  createAction: (inputs: QrCodeCreateInput[]) => Promise<BatchResult>;
};

type ParsedRow =
  | { ok: true; title: string; target_url: string; slug?: string }
  | { ok: false; line: string; reason: string };

function deriveTitle(url: string): string {
  const cleaned = url.replace(/^https?:\/\//i, "").replace(/^www\./i, "").replace(/\/$/, "");
  return cleaned.slice(0, 60) || url;
}

function normalizeUrl(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  if (t.startsWith("/")) return t;
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[\w-]+(\.[\w-]+)+/.test(t)) return `https://${t}`;
  return null;
}

function parseInput(text: string): ParsedRow[] {
  return text
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map<ParsedRow>((line) => {
      const parts = line.split(/\s*[|\t;]\s*/);
      let title: string;
      let urlRaw: string;
      let slug: string | undefined;

      if (parts.length === 1) {
        urlRaw = parts[0];
        title = deriveTitle(parts[0]);
      } else {
        title = parts[0];
        urlRaw = parts[1];
        slug = parts[2]?.trim() || undefined;
      }

      const url = normalizeUrl(urlRaw);
      if (!url) return { ok: false, line, reason: "Keine gültige URL erkannt" };
      if (!title.trim()) title = deriveTitle(url);
      return {
        ok: true,
        title: title.trim(),
        target_url: url,
        slug: slug ? slugify(slug) || undefined : undefined,
      };
    });
}

function ColorField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex items-center gap-2">
      <input
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-12 shrink-0 cursor-pointer rounded-md border border-border bg-transparent"
      />
      <Input value={value} onChange={(e) => onChange(e.target.value)} className="font-mono text-xs" />
    </div>
  );
}

export default function QrBatchClient({
  origin,
  campaignOptions = [],
  createAction,
}: QrBatchClientProps) {
  const [isPending, startTransition] = useTransition();
  const [text, setText] = useState("");
  const [campaign, setCampaign] = useState("");
  const [fgColor, setFgColor] = useState("#000000");
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [margin, setMargin] = useState(2);
  const [errorCorrection, setErrorCorrection] = useState<QrErrorCorrection>("M");
  const [result, setResult] = useState<BatchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState<"zip" | "pdf" | null>(null);

  const parsed = useMemo(() => parseInput(text), [text]);
  const valid = parsed.filter((r): r is Extract<ParsedRow, { ok: true }> => r.ok);
  const invalid = parsed.filter((r): r is Extract<ParsedRow, { ok: false }> => !r.ok);

  function handleSubmit() {
    setError(null);
    setResult(null);
    if (valid.length === 0) {
      setError("Keine gültigen Zeilen gefunden.");
      return;
    }
    const inputs: QrCodeCreateInput[] = valid.map((r) => ({
      title: r.title,
      target_url: r.target_url,
      slug: r.slug,
      campaign: campaign.trim() || null,
      fg_color: fgColor,
      bg_color: bgColor,
      margin,
      error_correction: errorCorrection,
    }));
    startTransition(async () => {
      try {
        const res = await createAction(inputs);
        setResult(res);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Batch-Erstellung fehlgeschlagen");
      }
    });
  }

  function pdfItems(codes: QrCodeRow[]): QrPdfItem[] {
    return codes.map((c) => ({
      opts: {
        value: `${origin}/q/${c.slug}`,
        fgColor: c.fg_color,
        bgColor: c.bg_color,
        margin: c.margin,
        errorCorrection: c.error_correction,
      },
      title: c.title,
    }));
  }

  async function downloadPdf() {
    if (!result?.created.length) return;
    setDownloading("pdf");
    try {
      downloadBlob(buildQrPdf(pdfItems(result.created)), "qr-codes-bogen.pdf");
    } finally {
      setDownloading(null);
    }
  }

  async function downloadZip() {
    if (!result?.created.length) return;
    setDownloading("zip");
    try {
      const files = await Promise.all(
        result.created.map(async (c) => {
          const blob = await qrToBlob(
            {
              value: `${origin}/q/${c.slug}`,
              fgColor: c.fg_color,
              bgColor: c.bg_color,
              margin: c.margin,
              errorCorrection: c.error_correction,
            },
            "png",
          );
          return {
            name: `${safeFilename(c.title)}-${c.slug}.png`,
            data: new Uint8Array(await blob.arrayBuffer()),
          };
        }),
      );
      downloadBlob(buildZip(files), "qr-codes.zip");
    } finally {
      setDownloading(null);
    }
  }

  // ── Result view ──
  if (result) {
    return (
      <div className="space-y-5">
        <div className="flex items-start gap-2 rounded-md border border-green-500/40 bg-green-500/10 p-3 text-sm">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
          <span>
            <strong>{result.created.length}</strong> QR-Codes erstellt
            {result.errors.length > 0 && ` · ${result.errors.length} fehlgeschlagen`}.
          </span>
        </div>

        {result.errors.length > 0 && (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">
            <p className="mb-2 flex items-center gap-2 font-medium text-destructive">
              <AlertTriangle className="h-4 w-4" /> Nicht erstellt
            </p>
            <ul className="space-y-1 text-xs text-muted-foreground">
              {result.errors.map((e) => (
                <li key={e.index}>
                  Zeile {e.index + 1} ({e.title}): {e.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {result.created.length > 0 && (
          <>
            <div className="flex flex-wrap gap-2">
              <Button onClick={downloadPdf} disabled={downloading !== null}>
                {downloading === "pdf" ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <FileText className="mr-1.5 h-4 w-4" />
                )}
                PDF-Bogen (alle)
              </Button>
              <Button variant="outline" onClick={downloadZip} disabled={downloading !== null}>
                {downloading === "zip" ? (
                  <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                ) : (
                  <FileArchive className="mr-1.5 h-4 w-4" />
                )}
                ZIP (PNG, alle)
              </Button>
              <Button asChild variant="ghost">
                <Link href="/admin/qr-codes">Zur Übersicht</Link>
              </Button>
            </div>

            <ul className="grid gap-2 sm:grid-cols-2">
              {result.created.map((c) => (
                <li
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate">{c.title}</span>
                  <Link
                    href={`/admin/qr-codes/${c.id}`}
                    className="shrink-0 font-mono text-xs text-primary hover:underline"
                  >
                    /q/{c.slug}
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}

        <Button
          variant="ghost"
          onClick={() => {
            setResult(null);
            setText("");
          }}
        >
          Weiteren Batch erstellen
        </Button>
      </div>
    );
  }

  // ── Input view ──
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
      <div className="space-y-5">
        {error && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="batch-input">Codes (eine Zeile pro QR-Code)</Label>
          <Textarea
            id="batch-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={12}
            className="font-mono text-xs"
            placeholder={`Format: Titel | Ziel-URL | Kurz-Code (optional)\n\nFlyer Innenstadt | https://example.com/innenstadt | innenstadt\nPlakat Bahnhof | https://example.com/bahnhof\nhttps://example.com/nur-eine-url`}
          />
          <p className="text-xs text-muted-foreground">
            Trennzeichen: <code>|</code>, Tab oder <code>;</code>. Nur eine URL pro Zeile reicht —
            Titel und Kurz-Code werden dann automatisch erzeugt.
          </p>
        </div>

        {parsed.length > 0 && (
          <div className="rounded-md border border-border p-3 text-sm">
            <p className="mb-2">
              <span className="font-medium text-foreground">{valid.length}</span> gültig
              {invalid.length > 0 && (
                <>
                  {" · "}
                  <span className="font-medium text-destructive">{invalid.length}</span> ungültig
                </>
              )}
            </p>
            {invalid.length > 0 && (
              <ul className="space-y-1 text-xs text-muted-foreground">
                {invalid.slice(0, 5).map((r, i) => (
                  <li key={i} className="truncate">
                    ⚠ {r.line} — {r.reason}
                  </li>
                ))}
                {invalid.length > 5 && <li>… und {invalid.length - 5} weitere</li>}
              </ul>
            )}
          </div>
        )}

        <Button onClick={handleSubmit} disabled={isPending || valid.length === 0}>
          {isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
          {valid.length > 0 ? `${valid.length} QR-Codes erstellen` : "QR-Codes erstellen"}
        </Button>
      </div>

      {/* Shared design for the whole batch */}
      <div className="lg:sticky lg:top-6 lg:self-start">
        <div className="space-y-4 rounded-md border border-border bg-card p-5">
          <h2 className="text-sm font-semibold">Kampagne &amp; Design (für alle Codes)</h2>
          <div className="space-y-2">
            <Label htmlFor="batch-campaign">Kampagne / Aktion (optional)</Label>
            <Input
              id="batch-campaign"
              list="batch-campaign-options"
              value={campaign}
              onChange={(e) => setCampaign(e.target.value)}
              placeholder="z. B. Flyer"
            />
            {campaignOptions.length > 0 && (
              <datalist id="batch-campaign-options">
                {campaignOptions.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            )}
          </div>
          <div className="space-y-2">
            <Label>Vordergrund</Label>
            <ColorField value={fgColor} onChange={setFgColor} />
          </div>
          <div className="space-y-2">
            <Label>Hintergrund</Label>
            <ColorField value={bgColor} onChange={setBgColor} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="batch-margin">Rand: {margin}</Label>
            <Input
              id="batch-margin"
              type="range"
              min={0}
              max={16}
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
            />
          </div>
          <div className="space-y-2">
            <Label>Fehlerkorrektur</Label>
            <Select
              value={errorCorrection}
              onValueChange={(v) => setErrorCorrection(v as QrErrorCorrection)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {QR_ERROR_CORRECTION_LEVELS.map((lvl) => (
                  <SelectItem key={lvl} value={lvl}>
                    {QR_ERROR_CORRECTION_LABELS[lvl]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
    </div>
  );
}
