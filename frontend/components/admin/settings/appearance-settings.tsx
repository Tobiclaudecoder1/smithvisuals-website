"use client";

import type React from "react";
import { useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  Cookie,
  Shield,
  Eye,
  Save,
  Loader2,
  CheckCircle2,
  X,
  Plus,
  Trash2,
  FileText,
  Link2,
  Instagram,
  Facebook,
  Youtube,
  Twitter,
  Linkedin,
  Github,
  Globe,
} from "lucide-react";

import type {
  CookieBannerConfig,
  CookieCategory,
  CookieBannerVariant,
} from "@/lib/cookies/types";
import type { FooterConfig, SocialLink, SocialPlatform } from "@/lib/footer/types";
import type { NavbarConfig } from "@/lib/navbar/types";
import { cn } from "@/lib/utils";
import MediaPickerDialog from "@/components/admin/media/media-picker-dialog";
import { ImageIcon, ArrowDown, ArrowUp, Megaphone } from "lucide-react";
import {
  INFO_RAIL_ICON_NAMES,
  type InfoRailConfig,
  type InfoRailItem,
} from "@/lib/header/types";
import { resolveInfoRailIcon } from "@/lib/header/info-rail-icons";

const VARIANT_OPTIONS: { value: CookieBannerVariant; label: string; description: string }[] = [
  { value: "minimal", label: "Minimal", description: "Schmaler Bottom-Bar. Kompakt und unauffällig." },
  { value: "classic", label: "Classic", description: "Voller Banner oder zentriertes Modal mit Icon und Details." },
  { value: "floating", label: "Floating", description: "Schwebende Card unten rechts. Elegant und modern." },
];

function VariantPreview({ variant, isActive }: { variant: CookieBannerVariant; isActive: boolean }) {
  return (
    <div className={cn("relative h-28 w-full rounded-md border bg-muted/30 overflow-hidden", isActive && "ring-2 ring-primary")}>
      {/* Mini mockup */}
      <div className="absolute inset-0 flex flex-col">
        {/* Fake page lines */}
        <div className="flex-1 space-y-2 p-3">
          <div className="h-2 w-3/4 rounded bg-muted-foreground/10" />
          <div className="h-2 w-1/2 rounded bg-muted-foreground/10" />
          <div className="h-2 w-2/3 rounded bg-muted-foreground/10" />
          <div className="h-2 w-1/3 rounded bg-muted-foreground/10" />
        </div>

        {variant === "minimal" && (
          <div className="border-t border-border bg-card px-2 py-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                <div className="h-1 w-16 rounded bg-muted-foreground/20" />
              </div>
              <div className="flex gap-1">
                <div className="h-3 w-8 rounded bg-muted-foreground/15" />
                <div className="h-3 w-10 rounded bg-primary/40" />
              </div>
            </div>
          </div>
        )}

        {variant === "classic" && (
          <div className="border-t border-border bg-card p-2 space-y-1">
            <div className="flex items-center gap-1.5">
              <div className="h-4 w-4 rounded bg-primary/20 flex items-center justify-center">
                <div className="h-2 w-2 rounded-sm bg-primary/40" />
              </div>
              <div className="h-1.5 w-14 rounded bg-foreground/20" />
            </div>
            <div className="h-1 w-full rounded bg-muted-foreground/10" />
            <div className="flex gap-1">
              <div className="h-3 w-14 rounded bg-primary/40" />
              <div className="h-3 w-10 rounded bg-muted-foreground/15" />
              <div className="h-3 w-10 rounded bg-muted-foreground/10" />
            </div>
          </div>
        )}

        {variant === "floating" && (
          <div className="absolute bottom-2 right-2 w-24 rounded-lg border border-border bg-card p-1.5 shadow-lg">
            <div className="mb-1 h-0.5 w-full rounded bg-primary/40" />
            <div className="space-y-0.5">
              <div className="flex items-center gap-1">
                <div className="h-2.5 w-2.5 rounded bg-primary/20" />
                <div className="h-1 w-10 rounded bg-foreground/20" />
              </div>
              <div className="h-0.5 w-full rounded bg-muted-foreground/10" />
              <div className="h-2.5 w-full rounded bg-primary/30" />
              <div className="flex gap-0.5">
                <div className="h-2 flex-1 rounded bg-muted-foreground/15" />
                <div className="h-2 flex-1 rounded bg-muted-foreground/10" />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function CookieBannerSection({
  initialConfig,
  saveCookieBanner,
}: {
  initialConfig: CookieBannerConfig;
  saveCookieBanner: (config: CookieBannerConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<CookieBannerConfig>({
    ...initialConfig,
    variant: initialConfig.variant ?? "classic",
    backdropBlur: initialConfig.backdropBlur ?? true,
    showReopenButton: initialConfig.showReopenButton ?? true,
    reopenPosition: initialConfig.reopenPosition ?? "bottom-left",
  });
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);
  const [showLivePreview, setShowLivePreview] = useState(false);

  function updateField<K extends keyof CookieBannerConfig>(key: K, value: CookieBannerConfig[K]) {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setResult(null);
  }

  function updateCategory(index: number, field: keyof CookieCategory, value: string | boolean) {
    setConfig((prev) => {
      const categories = [...prev.categories];
      categories[index] = { ...categories[index], [field]: value };
      return { ...prev, categories };
    });
    setResult(null);
  }

  function addCategory() {
    const id = `custom_${Date.now()}`;
    setConfig((prev) => ({
      ...prev,
      categories: [
        ...prev.categories,
        { id, label: "Neue Kategorie", description: "", required: false, defaultEnabled: false },
      ],
    }));
    setResult(null);
  }

  function removeCategory(index: number) {
    setConfig((prev) => ({
      ...prev,
      categories: prev.categories.filter((_, i) => i !== index),
    }));
    setResult(null);
  }

  function handleSave() {
    startTransition(async () => {
      const res = await saveCookieBanner(config);
      setResult(res.error ? { ok: false, error: res.error } : { ok: true });
    });
  }

  return (
    <>
      {/* Header Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Cookie className="h-5 w-5" />
              Cookie-Banner
            </CardTitle>
            <Badge
              className={cn(
                "text-xs",
                config.enabled
                  ? "bg-green-500/20 text-green-400"
                  : "bg-yellow-500/20 text-yellow-400",
              )}
            >
              {config.enabled ? "Aktiv" : "Deaktiviert"}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Enterprise Cookie-Consent-Management. Variante wählen, Texte anpassen, Kategorien verwalten.
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex items-center gap-3">
            <Label className="text-sm">Cookie-Banner aktivieren</Label>
            <Switch checked={config.enabled} onCheckedChange={(v) => updateField("enabled", v)} />
          </div>

          {!config.enabled && (
            <div className="rounded-md border border-yellow-500/30 bg-yellow-500/10 px-3 py-2 text-sm text-yellow-700 dark:text-yellow-300">
              Cookie-Banner ist deaktiviert
            </div>
          )}
        </CardContent>
      </Card>

      {/* Variante wählen */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Variante</CardTitle>
          <p className="text-sm text-muted-foreground">
            Wähle das Design des Cookie-Banners.
          </p>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-3">
            {VARIANT_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => updateField("variant", opt.value)}
                className={cn(
                  "rounded-md border p-3 text-left transition-all hover:border-primary/50",
                  config.variant === opt.value
                    ? "border-primary bg-primary/5 shadow-[0_0_0_1px_hsl(var(--primary)/0.3)]"
                    : "border-border",
                )}
              >
                <VariantPreview variant={opt.value} isActive={config.variant === opt.value} />
                <p className="mt-2 text-sm font-medium">{opt.label}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{opt.description}</p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Darstellung & Optionen */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Darstellung & Optionen</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {config.variant === "classic" && (
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Position (Classic-Variante)</Label>
              <Select value={config.position} onValueChange={(v) => updateField("position", v as "bottom" | "center")}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bottom">Unten (Banner)</SelectItem>
                  <SelectItem value="center">Zentriert (Modal)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-8">
            <div className="flex items-center gap-3">
              <Label className="text-xs text-muted-foreground">Hintergrund-Blur</Label>
              <Switch checked={config.backdropBlur} onCheckedChange={(v) => updateField("backdropBlur", v)} />
            </div>
            <div className="flex items-center gap-3">
              <Label className="text-xs text-muted-foreground">Reopen-Button anzeigen</Label>
              <Switch checked={config.showReopenButton} onCheckedChange={(v) => updateField("showReopenButton", v)} />
            </div>
          </div>

          {config.showReopenButton && (
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Reopen-Button Position</Label>
              <Select value={config.reopenPosition} onValueChange={(v) => updateField("reopenPosition", v as "bottom-left" | "bottom-right")}>
                <SelectTrigger className="w-48">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="bottom-left">Unten links</SelectItem>
                  <SelectItem value="bottom-right">Unten rechts</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowLivePreview(!showLivePreview)}
          >
            <Eye className="mr-1.5 h-4 w-4" />
            {showLivePreview ? "Preview ausblenden" : "Live-Preview"}
          </Button>

          {showLivePreview && (
            <div className="relative overflow-hidden rounded-md border border-border bg-background" style={{ height: 320 }}>
              <div className="absolute inset-0 flex flex-col p-6 opacity-30">
                <div className="space-y-3">
                  <div className="h-3 w-3/4 rounded bg-muted-foreground/20" />
                  <div className="h-3 w-1/2 rounded bg-muted-foreground/20" />
                  <div className="h-3 w-2/3 rounded bg-muted-foreground/20" />
                  <div className="h-2 w-full rounded bg-muted-foreground/10" />
                  <div className="h-2 w-5/6 rounded bg-muted-foreground/10" />
                  <div className="h-2 w-3/4 rounded bg-muted-foreground/10" />
                  <div className="h-2 w-1/2 rounded bg-muted-foreground/10" />
                </div>
              </div>
              <CookieBannerPreviewInline config={config} />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Texte */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Texte</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Überschrift</Label>
            <Input value={config.headline} onChange={(e) => updateField("headline", e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Beschreibung</Label>
            <Textarea value={config.description} onChange={(e) => updateField("description", e.target.value)} rows={3} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">&quot;Alle akzeptieren&quot; Button-Text</Label>
              <Input value={config.acceptAllLabel} onChange={(e) => updateField("acceptAllLabel", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">&quot;Nur essenzielle&quot; Button-Text</Label>
              <Input value={config.rejectAllLabel} onChange={(e) => updateField("rejectAllLabel", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">&quot;Auswahl speichern&quot; Button-Text</Label>
              <Input value={config.saveLabel} onChange={(e) => updateField("saveLabel", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">&quot;Einstellungen&quot; Button-Text</Label>
              <Input value={config.settingsLabel} onChange={(e) => updateField("settingsLabel", e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Links */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Links</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Datenschutz Link</Label>
              <Input value={config.privacyHref} onChange={(e) => updateField("privacyHref", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Datenschutz Label</Label>
              <Input value={config.privacyLabel} onChange={(e) => updateField("privacyLabel", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Impressum Link</Label>
              <Input value={config.imprintHref} onChange={(e) => updateField("imprintHref", e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Impressum Label</Label>
              <Input value={config.imprintLabel} onChange={(e) => updateField("imprintLabel", e.target.value)} />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Kategorien */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Kategorien</CardTitle>
          <p className="text-sm text-muted-foreground">
            Verwalte Cookie-Kategorien. Besucher können optionale Kategorien ein-/ausschalten.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {config.categories.map((cat, i) => (
            <div key={cat.id} className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">{cat.label || "Kategorie"}</p>
                {cat.id !== "essential" && (
                  <Button variant="ghost" size="sm" onClick={() => removeCategory(i)} className="text-muted-foreground hover:text-foreground">
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Bezeichnung</Label>
                  <Input value={cat.label} onChange={(e) => updateCategory(i, "label", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Beschreibung</Label>
                  <Input value={cat.description} onChange={(e) => updateCategory(i, "description", e.target.value)} />
                </div>
              </div>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground">Pflicht</Label>
                  <Switch checked={cat.required} onCheckedChange={(v) => updateCategory(i, "required", v)} disabled={cat.id === "essential"} />
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground">Standard aktiv</Label>
                  <Switch checked={cat.defaultEnabled} onCheckedChange={(v) => updateCategory(i, "defaultEnabled", v)} />
                </div>
              </div>
            </div>
          ))}
          <Button variant="outline" size="sm" onClick={addCategory}>
            Kategorie hinzufügen
          </Button>
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex items-center gap-3">
        <Button onClick={handleSave} disabled={isPending} size="sm">
          {isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
          Cookie-Banner Speichern
        </Button>
        {result && (
          <span className={cn("flex items-center gap-1 text-sm", result.ok ? "text-green-400" : "text-red-400")}>
            {result.ok ? (
              <><CheckCircle2 className="h-4 w-4" /> Gespeichert</>
            ) : (
              <><X className="h-4 w-4" /> {result.error}</>
            )}
          </span>
        )}
      </div>
    </>
  );
}

/** Inline preview for admin — renders a scaled-down version inside a container */
function CookieBannerPreviewInline({ config }: { config: CookieBannerConfig }) {
  const variant = config.variant ?? "classic";

  return (
    <div className="pointer-events-none absolute inset-0">
      {variant === "minimal" && (
        <div className="absolute inset-x-0 bottom-0 border-t border-border bg-card/95 backdrop-blur-xl">
          <div className="mx-auto max-w-5xl px-4 py-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Cookie className="h-3.5 w-3.5 shrink-0 text-primary" />
                <p className="text-xs text-muted-foreground line-clamp-1">{config.description}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {config.settingsLabel && (
                  <span className="rounded px-2 py-1 text-[10px] text-muted-foreground">{config.settingsLabel}</span>
                )}
                {config.rejectAllLabel && (
                  <span className="rounded border border-border px-2 py-1 text-[10px]">{config.rejectAllLabel}</span>
                )}
                {config.acceptAllLabel && (
                  <span className="rounded bg-primary px-2 py-1 text-[10px] text-primary-foreground">{config.acceptAllLabel}</span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {variant === "classic" && config.position === "bottom" && (
        <div className="absolute inset-x-0 bottom-0 border-t border-border bg-card/95 backdrop-blur-xl">
          <div className="mx-auto max-w-4xl space-y-2 p-4">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                <Shield className="h-3.5 w-3.5 text-primary" />
              </div>
              {config.headline && <h3 className="text-sm font-semibold">{config.headline}</h3>}
            </div>
            {config.description && <p className="text-xs text-muted-foreground line-clamp-2">{config.description}</p>}
            <div className="flex items-center gap-2">
              {config.acceptAllLabel && (
                <span className="rounded bg-primary px-3 py-1 text-[10px] text-primary-foreground">{config.acceptAllLabel}</span>
              )}
              {config.settingsLabel && (
                <span className="rounded border border-border px-3 py-1 text-[10px]">{config.settingsLabel}</span>
              )}
              {config.rejectAllLabel && (
                <span className="px-2 py-1 text-[10px] text-muted-foreground">{config.rejectAllLabel}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {variant === "classic" && config.position === "center" && (
        <div className="absolute inset-0 flex items-center justify-center">
          {config.backdropBlur && <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" />}
          <div className="relative mx-4 max-w-sm rounded-md border border-border bg-card p-4 shadow-2xl space-y-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10">
                <Shield className="h-3.5 w-3.5 text-primary" />
              </div>
              {config.headline && <h3 className="text-sm font-semibold">{config.headline}</h3>}
            </div>
            {config.description && <p className="text-xs text-muted-foreground line-clamp-2">{config.description}</p>}
            <div className="flex items-center gap-2">
              {config.acceptAllLabel && (
                <span className="rounded bg-primary px-3 py-1 text-[10px] text-primary-foreground">{config.acceptAllLabel}</span>
              )}
              {config.settingsLabel && (
                <span className="rounded border border-border px-3 py-1 text-[10px]">{config.settingsLabel}</span>
              )}
            </div>
          </div>
        </div>
      )}

      {variant === "floating" && (
        <>
          {config.backdropBlur && <div className="absolute inset-0 bg-black/30 backdrop-blur-[1px]" />}
          <div className="absolute bottom-3 right-3 w-52 rounded-md border border-border bg-card shadow-2xl overflow-hidden">
            <div className="h-0.5 w-full bg-linear-to-r from-primary/60 via-primary to-primary/60" />
            <div className="space-y-1.5 p-3">
              <div className="flex items-center gap-1.5">
                <div className="flex h-5 w-5 items-center justify-center rounded bg-primary/10">
                  <Shield className="h-3 w-3 text-primary" />
                </div>
                {config.headline && <h3 className="text-[11px] font-semibold">{config.headline}</h3>}
              </div>
              {config.description && <p className="text-[9px] leading-relaxed text-muted-foreground line-clamp-2">{config.description}</p>}
              {config.acceptAllLabel && (
                <div className="rounded bg-primary px-2 py-1 text-center text-[9px] text-primary-foreground">{config.acceptAllLabel}</div>
              )}
              <div className="flex gap-1">
                {config.settingsLabel && (
                  <div className="flex-1 rounded border border-border px-1 py-0.5 text-center text-[8px]">{config.settingsLabel}</div>
                )}
                {config.rejectAllLabel && (
                  <div className="flex-1 px-1 py-0.5 text-center text-[8px] text-muted-foreground">{config.rejectAllLabel}</div>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Reopen button preview */}
      {config.showReopenButton && (
        <div
          className={cn(
            "absolute flex h-6 w-6 items-center justify-center rounded-full border border-border bg-card shadow-md",
            config.reopenPosition === "bottom-right" ? "bottom-2 right-2" : "bottom-2 left-2",
            variant !== "floating" ? "" : "hidden",
          )}
        >
          <Cookie className="h-3 w-3 text-muted-foreground" />
        </div>
      )}
    </div>
  );
}

const SOCIAL_PLATFORM_OPTIONS: { value: SocialPlatform; label: string }[] = [
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
  { value: "youtube", label: "YouTube" },
  { value: "twitter", label: "Twitter / X" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "github", label: "GitHub" },
  { value: "website", label: "Website" },
];

const SOCIAL_PLATFORM_ICONS: Record<SocialPlatform, React.ComponentType<{ className?: string }>> = {
  instagram: Instagram,
  facebook: Facebook,
  youtube: Youtube,
  twitter: Twitter,
  linkedin: Linkedin,
  github: Github,
  website: Globe,
};

export function FooterSection({
  initialConfig,
  saveFooter,
}: {
  initialConfig: FooterConfig;
  saveFooter: (config: FooterConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<FooterConfig>({
    ...initialConfig,
    socialLinks: initialConfig.socialLinks ?? [],
  });
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);

  function updateField<K extends keyof FooterConfig>(key: K, value: FooterConfig[K]) {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setResult(null);
  }

  function addSocialLink() {
    const usedPlatforms = new Set(config.socialLinks.map((l) => l.platform));
    const next = SOCIAL_PLATFORM_OPTIONS.find((o) => !usedPlatforms.has(o.value));
    if (!next) return;
    updateField("socialLinks", [...config.socialLinks, { platform: next.value, url: "" }]);
  }

  function updateSocialLink(index: number, field: keyof SocialLink, value: string) {
    const updated = config.socialLinks.map((l, i) =>
      i === index ? { ...l, [field]: value } : l,
    );
    updateField("socialLinks", updated);
  }

  function removeSocialLink(index: number) {
    updateField("socialLinks", config.socialLinks.filter((_, i) => i !== index));
  }

  function handleSave() {
    startTransition(async () => {
      const res = await saveFooter(config);
      setResult(res.error ? { ok: false, error: res.error } : { ok: true });
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Footer
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Konfiguriere den Footer: Texte, Navigation, Theme-Switcher und Credit-Line.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5 rounded-lg border border-border p-3">
            <Label className="text-xs text-muted-foreground">Menü-Quelle</Label>
            <Select
              value={config.navSource}
              onValueChange={(v) => updateField("navSource", v as FooterConfig["navSource"])}
            >
              <SelectTrigger className="w-full sm:w-72">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="header">Gleiches Menü wie die Navbar</SelectItem>
                <SelectItem value="footer">Eigenes Footer-Menü</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-[10px] text-muted-foreground">
              Bei „Eigenes Footer-Menü“ werden die Einträge der Menü-Position{" "}
              <strong>Footer-Menü</strong> genutzt (Navigation → Menüpunkte). Solange dort noch
              nichts liegt, zeigt der Footer weiterhin das Navbar-Menü. Die kleine Link-Zeile
              unten (Impressum, Datenschutz …) kommt unabhängig davon aus der Position{" "}
              <strong>Footer — Rechtliches</strong>.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Seitenname (leer = Standard)</Label>
              <Input value={config.siteName} onChange={(e) => updateField("siteName", e.target.value)} placeholder="Standard aus brand-config" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Untertitel</Label>
              <Input value={config.subtitle} onChange={(e) => updateField("subtitle", e.target.value)} />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Navigation Überschrift</Label>
            <Input value={config.navHeading} onChange={(e) => updateField("navHeading", e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Copyright Text</Label>
            <Input value={config.copyrightText} onChange={(e) => updateField("copyrightText", e.target.value)} placeholder="© {{year}} {{siteName}}" />
            <p className="text-[10px] text-muted-foreground">Platzhalter: {"{{year}}"} und {"{{siteName}}"}</p>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Nav-Spalten</Label>
            <Select value={String(config.navColumns)} onValueChange={(v) => updateField("navColumns", Number(v) as 1 | 2)}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="1">1 Spalte</SelectItem>
                <SelectItem value="2">2 Spalten</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-8">
            <div className="flex items-center gap-3">
              <Label className="text-xs text-muted-foreground">Dark/Light Toggle</Label>
              <Switch checked={config.showThemeSwitcher} onCheckedChange={(v) => updateField("showThemeSwitcher", v)} />
            </div>
          </div>

          {/* Social Links */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-xs text-muted-foreground">Social Links (unter Subline)</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addSocialLink}
                disabled={config.socialLinks.length >= SOCIAL_PLATFORM_OPTIONS.length}
                className="h-7 gap-1 text-xs"
              >
                <Plus className="h-3 w-3" />
                Hinzufügen
              </Button>
            </div>
            {config.socialLinks.length === 0 && (
              <p className="text-xs text-muted-foreground/60">Keine Social Links konfiguriert.</p>
            )}
            {config.socialLinks.map((link, index) => {
              const PlatformIcon = SOCIAL_PLATFORM_ICONS[link.platform] ?? Link2;
              return (
                <div key={index} className="flex items-center gap-2">
                  <PlatformIcon className="h-4 w-4 shrink-0 text-muted-foreground" />
                  <Select
                    value={link.platform}
                    onValueChange={(v) => updateSocialLink(index, "platform", v)}
                  >
                    <SelectTrigger className="w-36 shrink-0">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SOCIAL_PLATFORM_OPTIONS.map((o) => (
                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    value={link.url}
                    onChange={(e) => updateSocialLink(index, "url", e.target.value)}
                    placeholder="https://..."
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-muted-foreground hover:text-destructive"
                    onClick={() => removeSocialLink(index)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Kontakt, Impressum & Credit */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Kontakt, Impressum &amp; Credit
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            E-Mail, Anschrift, V.i.S.d.P. und Ersteller-Hinweis im Footer.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">E-Mail</Label>
              <Input value={config.email ?? ""} onChange={(e) => updateField("email", e.target.value)} placeholder="post@example.com" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Telefon (optional)</Label>
              <Input value={config.phone ?? ""} onChange={(e) => updateField("phone", e.target.value)} placeholder="030 / 12345678" />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Organisation (Copyright)</Label>
              <Input value={config.organizationName ?? ""} onChange={(e) => updateField("organizationName", e.target.value)} placeholder="Firmenname e.V." />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Anschrift (einzeilig)</Label>
              <Input value={config.addressLine ?? ""} onChange={(e) => updateField("addressLine", e.target.value)} placeholder="Musterstraße 1, 12345 Musterstadt" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">V.i.S.d.P. (verantwortliche Person)</Label>
            <Input value={config.visdp ?? ""} onChange={(e) => updateField("visdp", e.target.value)} placeholder="Name der presserechtlich verantwortlichen Person" />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Ersteller-Name (optional)</Label>
              <Input value={config.creatorName ?? ""} onChange={(e) => updateField("creatorName", e.target.value)} placeholder="Tobias Jonas Ludwig" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Ersteller-URL (optional)</Label>
              <Input value={config.creatorUrl ?? ""} onChange={(e) => updateField("creatorUrl", e.target.value)} placeholder="https://example.com/" />
            </div>
          </div>
          <p className="text-[10px] text-muted-foreground">
            Credit-Zeile erscheint nur, wenn Name <em>und</em> URL gesetzt sind.
          </p>
        </CardContent>
      </Card>

      <div className="flex items-center gap-3">
        <Button onClick={handleSave} disabled={isPending} size="sm">
          {isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
          Footer Speichern
        </Button>
        {result && (
          <span className={cn("flex items-center gap-1 text-sm", result.ok ? "text-green-400" : "text-red-400")}>
            {result.ok ? <><CheckCircle2 className="h-4 w-4" /> Gespeichert</> : <><X className="h-4 w-4" /> {result.error}</>}
          </span>
        )}
      </div>
    </>
  );
}

// ---------------------------------------------------------------------------
// Navbar Section
// ---------------------------------------------------------------------------

export function NavbarSection({
  initialConfig,
  saveNavbar,
}: {
  initialConfig: NavbarConfig;
  saveNavbar: (config: NavbarConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<NavbarConfig>(initialConfig);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);
  const [pickerTarget, setPickerTarget] = useState<"logoSrc" | "logoSrcDark" | null>(null);

  function updateField<K extends keyof NavbarConfig>(key: K, value: NavbarConfig[K]) {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setResult(null);
  }

  function handleSave() {
    startTransition(async () => {
      const res = await saveNavbar(config);
      setResult(res.error ? { ok: false, error: res.error } : { ok: true });
    });
  }

  return (
    <>
      <MediaPickerDialog
        open={pickerTarget !== null}
        onOpenChange={(open) => { if (!open) setPickerTarget(null); }}
        onSelect={(url) => {
          if (pickerTarget) updateField(pickerTarget, url);
          setPickerTarget(null);
        }}
        mode="image"
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Link2 className="h-5 w-5" />
            Navbar
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Light logo */}
          <div className="space-y-2">
            <Label htmlFor="navbar-logo-src">Logo (Light Mode)</Label>
            <div className="flex gap-2">
              <Input
                id="navbar-logo-src"
                value={config.logoSrc}
                onChange={(e) => updateField("logoSrc", e.target.value)}
                placeholder="/layout/logo.png"
                className="flex-1"
              />
              <Button type="button" variant="outline" size="sm" onClick={() => setPickerTarget("logoSrc")}>
                <ImageIcon className="mr-1.5 h-3.5 w-3.5" />
                Auswählen
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Pfad aus dem Media-Ordner oder absolute URL. Leer lassen um kein Logo anzuzeigen.</p>
          </div>

          {/* Dark logo */}
          <div className="space-y-2">
            <Label htmlFor="navbar-logo-src-dark">Logo (Dark Mode)</Label>
            <div className="flex gap-2">
              <Input
                id="navbar-logo-src-dark"
                value={config.logoSrcDark}
                onChange={(e) => updateField("logoSrcDark", e.target.value)}
                placeholder="/nextcms/nextcms_logo_dark.gif"
                className="flex-1"
              />
              <Button type="button" variant="outline" size="sm" onClick={() => setPickerTarget("logoSrcDark")}>
                <ImageIcon className="mr-1.5 h-3.5 w-3.5" />
                Auswählen
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">Wird im Dark Mode angezeigt. Leer lassen um das Light-Logo zu verwenden.</p>
          </div>

          {/* Alt text */}
          <div className="space-y-2">
            <Label htmlFor="navbar-logo-alt">Alt-Text</Label>
            <Input
              id="navbar-logo-alt"
              value={config.logoAlt}
              onChange={(e) => updateField("logoAlt", e.target.value)}
              placeholder="Logo"
            />
          </div>

          {/* Preview */}
          {(config.logoSrc || config.logoSrcDark) && (
            <div className="flex items-center gap-6 rounded-lg border border-border bg-muted/30 px-4 py-3">
              {config.logoSrc && (
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin-editable arbitrary-host/local logo URL; next/image would error on un-whitelisted hosts */}
                  <img src={config.logoSrc} alt={config.logoAlt} className="h-9 w-9 shrink-0 object-contain" />
                  <p className="text-xs text-muted-foreground">Light</p>
                </div>
              )}
              {config.logoSrcDark && (
                <div className="flex items-center gap-2">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin-editable arbitrary-host/local logo URL; next/image would error on un-whitelisted hosts */}
                  <img src={config.logoSrcDark} alt={config.logoAlt} className="h-9 w-9 shrink-0 object-contain" />
                  <p className="text-xs text-muted-foreground">Dark</p>
                </div>
              )}
            </div>
          )}

          <div className="flex items-center gap-3 pt-2">
            <Button onClick={handleSave} disabled={isPending} size="sm">
              {isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
              Navbar Speichern
            </Button>
            {result && (
              <span className={cn("flex items-center gap-1 text-sm", result.ok ? "text-green-400" : "text-red-400")}>
                {result.ok ? <><CheckCircle2 className="h-4 w-4" /> Gespeichert</> : <><X className="h-4 w-4" /> {result.error}</>}
              </span>
            )}
          </div>
        </CardContent>
      </Card>
    </>
  );
}

/* ── Info-Leiste (oberer Banner) ─────────────────────────────────────────── */

function isoToLocalInput(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
}

function localInputToIso(value: string): string {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString();
}

function newRailId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `item-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
  }
}

export function InfoRailSection({
  initialConfig,
  saveInfoRail,
}: {
  initialConfig: InfoRailConfig;
  saveInfoRail: (config: InfoRailConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<InfoRailConfig>(initialConfig);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);

  function patch(next: Partial<InfoRailConfig>) {
    setConfig((prev) => ({ ...prev, ...next }));
    setResult(null);
  }
  function patchCountdown(next: Partial<InfoRailConfig["countdown"]>) {
    setConfig((prev) => ({ ...prev, countdown: { ...prev.countdown, ...next } }));
    setResult(null);
  }
  function patchStyle(next: Partial<InfoRailConfig["style"]>) {
    setConfig((prev) => ({ ...prev, style: { ...prev.style, ...next } }));
    setResult(null);
  }

  function updateItem(id: string, next: Partial<InfoRailItem>) {
    setConfig((prev) => ({
      ...prev,
      items: prev.items.map((it) => (it.id === id ? { ...it, ...next } : it)),
    }));
    setResult(null);
  }
  function addItem() {
    setConfig((prev) => ({
      ...prev,
      items: [...prev.items, { id: newRailId(), icon: "Info", text: "", textEn: "", href: "" }],
    }));
    setResult(null);
  }
  function removeItem(id: string) {
    setConfig((prev) => ({ ...prev, items: prev.items.filter((it) => it.id !== id) }));
    setResult(null);
  }
  function moveItem(index: number, dir: -1 | 1) {
    setConfig((prev) => {
      const items = [...prev.items];
      const target = index + dir;
      if (target < 0 || target >= items.length) return prev;
      [items[index], items[target]] = [items[target], items[index]];
      return { ...prev, items };
    });
    setResult(null);
  }

  function handleSave() {
    startTransition(async () => {
      const res = await saveInfoRail(config);
      setResult(res.error ? { ok: false, error: res.error } : { ok: true });
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Megaphone className="h-5 w-5" />
          Info-Leiste (oberer Banner)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {/* Master toggle */}
        <div className="flex items-center justify-between rounded-lg border border-border p-3">
          <div>
            <Label className="cursor-pointer">Leiste anzeigen</Label>
            <p className="text-xs text-muted-foreground">
              Schaltet den schmalen Banner über der Navigation komplett ein/aus.
            </p>
          </div>
          <Switch checked={config.enabled} onCheckedChange={(v) => patch({ enabled: v })} />
        </div>

        {/* Items */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label>Info-Punkte</Label>
            <Button type="button" variant="outline" size="sm" onClick={addItem}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Punkt hinzufügen
            </Button>
          </div>

          {config.items.length === 0 && (
            <p className="text-xs text-muted-foreground">Keine Punkte — füge einen hinzu.</p>
          )}

          {config.items.map((item, index) => {
            const Icon = resolveInfoRailIcon(item.icon);
            return (
              <div key={item.id} className="space-y-3 rounded-md border border-border p-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-muted">
                    <Icon className="h-4 w-4" />
                  </span>
                  <Select value={item.icon} onValueChange={(v) => updateItem(item.id, { icon: v })}>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {INFO_RAIL_ICON_NAMES.map((name) => (
                        <SelectItem key={name} value={name}>
                          {name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <div className="ml-auto flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => moveItem(index, -1)}
                      disabled={index === 0}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => moveItem(index, 1)}
                      disabled={index === config.items.length - 1}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive"
                      onClick={() => removeItem(item.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label className="text-xs">Text (DE)</Label>
                    <Input
                      value={item.text}
                      onChange={(e) => updateItem(item.id, { text: e.target.value })}
                      placeholder="z. B. Tag der offenen Tür: 28. September"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Text (EN, optional)</Label>
                    <Input
                      value={item.textEn ?? ""}
                      onChange={(e) => updateItem(item.id, { textEn: e.target.value })}
                      placeholder="Open house: Sept 28"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Link (optional)</Label>
                  <Input
                    value={item.href ?? ""}
                    onChange={(e) => updateItem(item.id, { href: e.target.value })}
                    placeholder="/programm oder https://…"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Countdown */}
        <div className="space-y-3 rounded-md border border-border p-3">
          <div className="flex items-center justify-between">
            <div>
              <Label className="cursor-pointer">Countdown-Timer</Label>
              <p className="text-xs text-muted-foreground">Live-Countdown bis zu einem Datum (z. B. Launch oder Event).</p>
            </div>
            <Switch
              checked={config.countdown.enabled}
              onCheckedChange={(v) => patchCountdown({ enabled: v })}
            />
          </div>
          {config.countdown.enabled && (
            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs">Zieldatum &amp; Uhrzeit</Label>
                <Input
                  type="datetime-local"
                  value={isoToLocalInput(config.countdown.target)}
                  onChange={(e) => patchCountdown({ target: localInputToIso(e.target.value) })}
                />
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Label (DE)</Label>
                  <Input
                    value={config.countdown.label}
                    onChange={(e) => patchCountdown({ label: e.target.value })}
                    placeholder="Noch bis zum Start"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Label (EN)</Label>
                  <Input
                    value={config.countdown.labelEn ?? ""}
                    onChange={(e) => patchCountdown({ labelEn: e.target.value })}
                    placeholder="Until launch"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Text nach Ablauf (DE)</Label>
                  <Input
                    value={config.countdown.expiredText}
                    onChange={(e) => patchCountdown({ expiredText: e.target.value })}
                    placeholder="Heute ist es soweit!"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Text nach Ablauf (EN)</Label>
                  <Input
                    value={config.countdown.expiredTextEn ?? ""}
                    onChange={(e) => patchCountdown({ expiredTextEn: e.target.value })}
                    placeholder="The day is here!"
                  />
                </div>
              </div>
              <div className="flex items-center justify-between">
                <Label className="text-xs">Nach Ablauf ausblenden</Label>
                <Switch
                  checked={config.countdown.hideWhenExpired}
                  onCheckedChange={(v) => patchCountdown({ hideWhenExpired: v })}
                />
              </div>
            </div>
          )}
        </div>

        {/* Style */}
        <div className="space-y-3 rounded-md border border-border p-3">
          <Label>Farben (optional, leer = Standard)</Label>
          <div className="grid gap-3 sm:grid-cols-3">
            <RailColorField
              label="Hintergrund"
              value={config.style.bgColor}
              onChange={(v) => patchStyle({ bgColor: v })}
            />
            <RailColorField
              label="Text"
              value={config.style.textColor}
              onChange={(v) => patchStyle({ textColor: v })}
            />
            <RailColorField
              label="Akzent"
              value={config.style.accentColor}
              onChange={(v) => patchStyle({ accentColor: v })}
            />
          </div>
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button onClick={handleSave} disabled={isPending} size="sm">
            {isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
            Info-Leiste Speichern
          </Button>
          {result && (
            <span className={cn("flex items-center gap-1 text-sm", result.ok ? "text-green-400" : "text-red-400")}>
              {result.ok ? <><CheckCircle2 className="h-4 w-4" /> Gespeichert</> : <><X className="h-4 w-4" /> {result.error}</>}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function RailColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          value={value || "#000000"}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-border bg-transparent"
        />
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Standard"
          className="font-mono text-xs"
        />
        {value && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onChange("")}>
            <X className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </div>
  );
}
