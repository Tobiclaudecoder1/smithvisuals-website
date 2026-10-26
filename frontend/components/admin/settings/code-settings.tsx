"use client";

import { useState, useTransition } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Code2, Save, Loader2, CheckCircle2, X, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SiteInjectionConfig, ScriptEntry } from "@/lib/site-injection/types";

export function SiteInjectionSection({
  initialConfig,
  saveSiteInjection,
}: {
  initialConfig: SiteInjectionConfig;
  saveSiteInjection: (config: SiteInjectionConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<SiteInjectionConfig>(initialConfig);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);

  function updateScript(index: number, field: keyof ScriptEntry, value: string | boolean) {
    setConfig((prev) => {
      const scripts = [...prev.scripts];
      scripts[index] = { ...scripts[index], [field]: value };
      return { ...prev, scripts };
    });
    setResult(null);
  }

  function addScript() {
    setConfig((prev) => ({
      ...prev,
      scripts: [
        ...prev.scripts,
        {
          id: `script_${Date.now()}`,
          label: "Neues Script",
          src: "",
          position: "body-end" as const,
          strategy: "async" as const,
          requiredCookieCategory: "",
          enabled: false,
        },
      ],
    }));
    setResult(null);
  }

  function removeScript(index: number) {
    setConfig((prev) => ({
      ...prev,
      scripts: prev.scripts.filter((_, i) => i !== index),
    }));
    setResult(null);
  }

  function handleSave() {
    startTransition(async () => {
      const res = await saveSiteInjection(config);
      setResult(res.error ? { ok: false, error: res.error } : { ok: true });
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Code2 className="h-5 w-5" />
            Custom Code & CSS
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Globales CSS und externe Scripts einbinden. Scripts werden im Root-Layout geladen.
          </p>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Custom CSS */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Globales Custom CSS</Label>
            <textarea
              value={config.customCss}
              onChange={(e) => {
                setConfig((prev) => ({ ...prev, customCss: e.target.value }));
                setResult(null);
              }}
              rows={8}
              className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-xs placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
              placeholder={`/* Custom CSS hier einfügen */\n.my-class {\n  color: red;\n}`}
              spellCheck={false}
            />
            <p className="text-[10px] text-muted-foreground">
              Wird als {'<style>'}-Tag im {'<head>'} eingefügt. Verfügbar auf allen Seiten.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* External Scripts */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-base">Externe Scripts</CardTitle>
            <Button variant="outline" size="sm" onClick={addScript}>
              <Plus className="mr-1 h-3.5 w-3.5" />
              Script hinzufügen
            </Button>
          </div>
          <p className="text-sm text-muted-foreground">
            Analytics, Tracking-Pixel, Chat-Widgets und andere externe Scripts verwalten.
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          {config.scripts.length === 0 && (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Keine Scripts konfiguriert.
            </p>
          )}
          {config.scripts.map((script, i) => (
            <div key={script.id} className="rounded-lg border border-border p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Switch checked={script.enabled} onCheckedChange={(v) => updateScript(i, "enabled", v)} />
                  <p className="text-sm font-medium">{script.label || "Script"}</p>
                  <Badge className={cn("text-[9px]", script.enabled ? "bg-green-500/20 text-green-400" : "bg-muted text-muted-foreground")}>
                    {script.enabled ? "Aktiv" : "Aus"}
                  </Badge>
                </div>
                <Button variant="ghost" size="sm" onClick={() => removeScript(i)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Bezeichnung</Label>
                  <Input value={script.label} onChange={(e) => updateScript(i, "label", e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Cookie-Kategorie</Label>
                  <Input value={script.requiredCookieCategory} onChange={(e) => updateScript(i, "requiredCookieCategory", e.target.value)} placeholder="z.B. analytics (leer = immer)" />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">
                  {script.strategy === "inline" ? "Script-Code" : "Script-URL"}
                </Label>
                {script.strategy === "inline" ? (
                  <textarea
                    value={script.src}
                    onChange={(e) => updateScript(i, "src", e.target.value)}
                    rows={3}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 font-mono text-xs placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                    placeholder="console.log('Hello');"
                    spellCheck={false}
                  />
                ) : (
                  <Input value={script.src} onChange={(e) => updateScript(i, "src", e.target.value)} placeholder="https://example.com/script.js" className="font-mono text-xs" />
                )}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Position</Label>
                  <Select value={script.position} onValueChange={(v) => updateScript(i, "position", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="head">Head</SelectItem>
                      <SelectItem value="body-start">Body Start</SelectItem>
                      <SelectItem value="body-end">Body End</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Lade-Strategie</Label>
                  <Select value={script.strategy} onValueChange={(v) => updateScript(i, "strategy", v)}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="async">Async</SelectItem>
                      <SelectItem value="defer">Defer</SelectItem>
                      <SelectItem value="blocking">Blocking</SelectItem>
                      <SelectItem value="inline">Inline Script</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex items-center gap-3">
        <Button onClick={handleSave} disabled={isPending} size="sm">
          {isPending ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Save className="mr-1 h-4 w-4" />}
          Code & CSS Speichern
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
