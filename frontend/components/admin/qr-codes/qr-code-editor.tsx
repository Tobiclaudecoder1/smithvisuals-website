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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  QR_ERROR_CORRECTION_LABELS,
  QR_ERROR_CORRECTION_LEVELS,
  type QrCodeCreateInput,
  type QrCodeRow,
  type QrErrorCorrection,
} from "@/lib/qr-codes/types";
import { slugify } from "@/lib/qr-codes/slug";
import { AlertTriangle, Check, Copy, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import QrPreview from "./qr-preview";

export type QrEditorResult = { error: string | null; id?: string };

type QrCodeEditorProps = {
  mode: "create" | "edit";
  origin: string;
  initial?: QrCodeRow | null;
  /** Already-used campaign names for the autocomplete datalist (optional). */
  campaignOptions?: string[];
  onSubmit: (input: QrCodeCreateInput) => Promise<QrEditorResult>;
};

export default function QrCodeEditor({
  mode,
  origin,
  initial,
  campaignOptions = [],
  onSubmit,
}: QrCodeEditorProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [slugTouched, setSlugTouched] = useState(mode === "edit");

  const [title, setTitle] = useState(initial?.title ?? "");
  const [targetUrl, setTargetUrl] = useState(initial?.target_url ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [campaign, setCampaign] = useState(initial?.campaign ?? "");
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [fgColor, setFgColor] = useState(initial?.fg_color ?? "#000000");
  const [bgColor, setBgColor] = useState(initial?.bg_color ?? "#FFFFFF");
  const [margin, setMargin] = useState(initial?.margin ?? 2);
  const [errorCorrection, setErrorCorrection] = useState<QrErrorCorrection>(
    initial?.error_correction ?? "M",
  );

  const previewSlug = slug.trim() || "vorschau";
  const redirectUrl = `${origin}/q/${previewSlug}`;

  function handleTitleChange(value: string) {
    setTitle(value);
    if (mode === "create" && !slugTouched) {
      setSlug(slugify(value));
    }
  }

  function handleSubmit() {
    setError(null);
    if (!title.trim()) {
      setError("Bitte einen Titel angeben.");
      return;
    }
    if (!targetUrl.trim()) {
      setError("Bitte eine Ziel-URL angeben.");
      return;
    }
    startTransition(async () => {
      const result = await onSubmit({
        title,
        target_url: targetUrl,
        slug: slug.trim() || undefined,
        description: description.trim() || null,
        campaign: campaign.trim() || null,
        is_active: isActive,
        fg_color: fgColor,
        bg_color: bgColor,
        margin,
        error_correction: errorCorrection,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      if (mode === "create" && result.id) {
        router.push(`/admin/qr-codes/${result.id}`);
      } else {
        router.refresh();
      }
    });
  }

  function copyRedirect() {
    navigator.clipboard.writeText(redirectUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      {/* ── Form ── */}
      <div className="space-y-5">
        {error && (
          <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="qr-title">Titel</Label>
          <Input
            id="qr-title"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="z. B. Flyer Frühjahrsaktion"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="qr-target">Ziel-URL</Label>
          <Input
            id="qr-target"
            value={targetUrl}
            onChange={(e) => setTargetUrl(e.target.value)}
            placeholder="https://example.com/aktion"
          />
          <p className="text-xs text-muted-foreground">
            Jederzeit änderbar — der gedruckte QR-Code bleibt gleich.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="qr-slug">Kurz-Code (Slug)</Label>
          <Input
            id="qr-slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""));
            }}
            placeholder="fruehjahr"
          />
          <button
            type="button"
            onClick={copyRedirect}
            className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            {copied ? <Check className="h-3 w-3 text-green-500" /> : <Copy className="h-3 w-3" />}
            {redirectUrl}
          </button>
        </div>

        <div className="space-y-2">
          <Label htmlFor="qr-campaign">Kampagne / Aktion (optional)</Label>
          <Input
            id="qr-campaign"
            list="qr-campaign-options"
            value={campaign}
            onChange={(e) => setCampaign(e.target.value)}
            placeholder="z. B. Plakat Innenstadt, Flyer, Messestand"
          />
          {campaignOptions.length > 0 && (
            <datalist id="qr-campaign-options">
              {campaignOptions.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          )}
          <p className="text-xs text-muted-foreground">
            Codes mit gleicher Kampagne werden in der Statistik zusammen ausgewertet.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="qr-desc">Notiz (optional)</Label>
          <Textarea
            id="qr-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Interne Notiz, wo der Code eingesetzt wird…"
            rows={2}
          />
        </div>

        <div className="flex items-center justify-between rounded-md border border-border p-3">
          <div>
            <Label htmlFor="qr-active" className="cursor-pointer">
              Aktiv
            </Label>
            <p className="text-xs text-muted-foreground">
              Inaktive Codes leiten nicht weiter (Besucher landen auf der Startseite).
            </p>
          </div>
          <Switch id="qr-active" checked={isActive} onCheckedChange={setIsActive} />
        </div>

        {/* Design */}
        <div className="grid gap-4 rounded-md border border-border p-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="qr-fg">Vordergrund</Label>
            <ColorField id="qr-fg" value={fgColor} onChange={setFgColor} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="qr-bg">Hintergrund</Label>
            <ColorField id="qr-bg" value={bgColor} onChange={setBgColor} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="qr-margin">Rand: {margin}</Label>
            <Input
              id="qr-margin"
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

        <div className="flex items-center gap-3">
          <Button onClick={handleSubmit} disabled={isPending}>
            {isPending && <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />}
            {mode === "create" ? "QR-Code erstellen" : "Änderungen speichern"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => router.push("/admin/qr-codes")}
            disabled={isPending}
          >
            Abbrechen
          </Button>
        </div>
      </div>

      {/* ── Live preview ── */}
      <div className="lg:sticky lg:top-6 lg:self-start">
        <div className="rounded-md border border-border bg-card p-5">
          <h2 className="mb-4 text-sm font-semibold">Vorschau</h2>
          <QrPreview
            value={redirectUrl}
            fgColor={fgColor}
            bgColor={bgColor}
            margin={margin}
            errorCorrection={errorCorrection}
            filename={slug.trim() || slugify(title) || "qr-code"}
          />
          {mode === "create" && (
            <p className="mt-3 text-center text-[11px] text-muted-foreground">
              Der endgültige Code wird nach dem Speichern mit dem finalen Slug erzeugt.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function ColorField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <input
        id={id}
        type="color"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-12 shrink-0 cursor-pointer rounded-md border border-border bg-transparent"
      />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="font-mono text-xs"
      />
    </div>
  );
}
