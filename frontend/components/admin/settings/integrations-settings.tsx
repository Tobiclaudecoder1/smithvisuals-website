"use client";

import { useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";

import {
  Bot,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  Loader2,
  Save,
  Shield,
  Sparkles,
  X,
} from "lucide-react";

import type { AiConfig } from "@/lib/ai/ai-helper";
import type { PdfBrandConfig } from "@/lib/pdf/config";
import type { StripeConfig } from "@/lib/payments/types";

import { cn } from "@/lib/utils";

/* ─── AI Section ─── */

export function AiSection({
  initialConfig,
  saveAi,
}: {
  initialConfig: AiConfig;
  saveAi: (config: AiConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<AiConfig>(initialConfig);
  const [showKey, setShowKey] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [saveResult, setSaveResult] = useState<{
    ok: boolean;
    error?: string;
  } | null>(null);

  function updateField<K extends keyof AiConfig>(key: K, value: AiConfig[K]) {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setSaveResult(null);
  }

  function handleSave() {
    startTransition(async () => {
      const { error } = await saveAi(config);
      setSaveResult(error ? { ok: false, error } : { ok: true });
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" />
            KI Assistent (OpenAI)
          </CardTitle>
          <Badge
            className={cn(
              "text-xs",
              config.enabled && config.apiKey
                ? "bg-purple-500/20 text-purple-400"
                : "bg-muted text-muted-foreground",
            )}
          >
            {config.enabled && config.apiKey ? "Aktiv" : "Deaktiviert"}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-sm text-muted-foreground">
          Aktiviere den KI-Assistenten um Textvorschläge in SEO, Blog, Props
          Manager und weiteren Bereichen zu erhalten.
        </p>

        <div className="flex items-center gap-3">
          <Label className="text-sm">KI aktivieren</Label>
          <Switch
            checked={config.enabled}
            onCheckedChange={(v) => updateField("enabled", v)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs text-muted-foreground flex items-center gap-1">
              <Sparkles className="h-3 w-3" /> OpenAI API Key
            </Label>
            <div className="relative">
              <Input
                type={showKey ? "text" : "password"}
                value={config.apiKey}
                onChange={(e) => updateField("apiKey", e.target.value)}
                placeholder="sk-..."
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowKey(!showKey)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showKey ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Modell</Label>
            <select
              value={config.model}
              onChange={(e) => updateField("model", e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm focus:outline-hidden focus:ring-1 focus:ring-ring"
            >
              <option value="gpt-4o-mini">GPT-4o Mini (schnell & günstig)</option>
              <option value="gpt-4o">GPT-4o (beste Qualität)</option>
              <option value="gpt-4.1-mini">GPT-4.1 Mini</option>
              <option value="gpt-4.1">GPT-4.1</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={handleSave} disabled={isPending} size="sm">
            {isPending ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-1 h-4 w-4" />
            )}
            AI Speichern
          </Button>
          {saveResult && (
            <span
              className={cn(
                "flex items-center gap-1 text-sm",
                saveResult.ok ? "text-green-400" : "text-red-400",
              )}
            >
              {saveResult.ok ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Gespeichert
                </>
              ) : (
                <>
                  <X className="h-4 w-4" /> {saveResult.error}
                </>
              )}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── PDF Brand Section ─── */

export function PdfBrandSection({
  initialConfig,
  savePdfBrand,
}: {
  initialConfig: PdfBrandConfig;
  savePdfBrand: (config: PdfBrandConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<PdfBrandConfig>(initialConfig);
  const [isPending, startTransition] = useTransition();
  const [saveResult, setSaveResult] = useState<{
    ok: boolean;
    error?: string;
  } | null>(null);

  function updateField<K extends keyof PdfBrandConfig>(key: K, value: PdfBrandConfig[K]) {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setSaveResult(null);
  }

  function handleSave() {
    startTransition(async () => {
      const { error } = await savePdfBrand(config);
      setSaveResult(error ? { ok: false, error } : { ok: true });
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            PDF Branding
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <p className="text-sm text-muted-foreground">
          Logo und Branding für PDF-Exporte (Trainingspläne, Ernährungspläne).
        </p>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground flex items-center gap-1">
            <ImageIcon className="h-3 w-3" /> Logo URL
          </Label>
          <Input
            value={config.logoUrl}
            onChange={(e) => updateField("logoUrl", e.target.value)}
            placeholder="https://... (öffentlich erreichbare URL)"
          />
          <p className="text-xs text-muted-foreground">
            PNG oder JPG, empfohlen 200×200px. URL muss öffentlich zugänglich sein.
          </p>
          {config.logoUrl && (
            <div className="mt-2 flex items-center gap-3 rounded-lg border border-border bg-muted/30 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element -- admin pastes arbitrary public URL; onError hide needs raw <img>; next/image would error on un-whitelisted hosts */}
              <img
                src={config.logoUrl}
                alt="Logo Preview"
                className="h-12 w-12 rounded object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
              <span className="text-xs text-muted-foreground">Logo Vorschau</span>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Firmenname</Label>
            <Input
              value={config.brandName}
              onChange={(e) => updateField("brandName", e.target.value)}
              placeholder="Physiques Unlimited"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Untertitel</Label>
            <Input
              value={config.brandSubtitle}
              onChange={(e) => updateField("brandSubtitle", e.target.value)}
              placeholder="Personal Training & Coaching"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs text-muted-foreground">Akzentfarbe</Label>
          <div className="flex items-center gap-3">
            <input
              type="color"
              value={config.accentColor}
              onChange={(e) => updateField("accentColor", e.target.value)}
              className="h-9 w-14 cursor-pointer rounded border border-border bg-background"
            />
            <Input
              value={config.accentColor}
              onChange={(e) => updateField("accentColor", e.target.value)}
              placeholder="#10b981"
              className="w-32"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={handleSave} disabled={isPending} size="sm">
            {isPending ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-1 h-4 w-4" />
            )}
            Branding Speichern
          </Button>
          {saveResult && (
            <span
              className={cn(
                "flex items-center gap-1 text-sm",
                saveResult.ok ? "text-green-400" : "text-red-400",
              )}
            >
              {saveResult.ok ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Gespeichert
                </>
              ) : (
                <>
                  <X className="h-4 w-4" /> {saveResult.error}
                </>
              )}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

/* ─── Stripe Section ─── */

export function StripeSection({
  initialConfig,
  saveStripe,
}: {
  initialConfig: StripeConfig;
  saveStripe: (config: StripeConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<StripeConfig>(initialConfig);
  const [showSecret, setShowSecret] = useState(false);
  const [showWebhook, setShowWebhook] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);

  function updateField<K extends keyof StripeConfig>(key: K, value: StripeConfig[K]) {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setResult(null);
  }

  function handleSave() {
    startTransition(async () => {
      const res = await saveStripe(config);
      setResult(res.error ? { ok: false, error: res.error } : { ok: true });
    });
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Stripe Payment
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
          Stripe-Integration für Event-Paywalls. Derzeit vorbereitet — aktiviere erst, wenn Stripe-Daten hinterlegt sind.
        </p>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex items-center gap-3">
          <Label className="text-sm">Stripe aktivieren</Label>
          <Switch
            checked={config.enabled}
            onCheckedChange={(v) => updateField("enabled", v)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs text-muted-foreground">Publishable Key</Label>
            <Input
              value={config.publishableKey}
              onChange={(e) => updateField("publishableKey", e.target.value)}
              placeholder="pk_test_..."
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs text-muted-foreground">Secret Key</Label>
            <div className="relative">
              <Input
                type={showSecret ? "text" : "password"}
                value={config.secretKey}
                onChange={(e) => updateField("secretKey", e.target.value)}
                placeholder="sk_test_..."
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowSecret(!showSecret)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs text-muted-foreground">Webhook Secret</Label>
            <div className="relative">
              <Input
                type={showWebhook ? "text" : "password"}
                value={config.webhookSecret}
                onChange={(e) => updateField("webhookSecret", e.target.value)}
                placeholder="whsec_..."
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowWebhook(!showWebhook)}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showWebhook ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Währung</Label>
            <Input
              value={config.currency}
              onChange={(e) => updateField("currency", e.target.value.toUpperCase())}
              placeholder="EUR"
              maxLength={3}
            />
          </div>
        </div>

        {!config.enabled && (
          <div className="rounded-md border border-yellow-500/30 bg-yellow-500/10 px-3 py-2 text-sm text-yellow-700 dark:text-yellow-300">
            Stripe ist derzeit deaktiviert. Event-Paywalls sind nicht aktiv — alle Events sind kostenlos zugänglich.
          </div>
        )}

        <div className="flex items-center gap-3">
          <Button onClick={handleSave} disabled={isPending} size="sm">
            {isPending ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-1 h-4 w-4" />
            )}
            Stripe Speichern
          </Button>
          {result && (
            <span
              className={cn(
                "flex items-center gap-1 text-sm",
                result.ok ? "text-green-400" : "text-red-400",
              )}
            >
              {result.ok ? (
                <>
                  <CheckCircle2 className="h-4 w-4" /> Gespeichert
                </>
              ) : (
                <>
                  <X className="h-4 w-4" /> {result.error}
                </>
              )}
            </span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
