"use client";

import { useState, useTransition } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ApiConfig } from "@/lib/settings/api-config";

import {
  Key,
  Save,
  Loader2,
  CheckCircle2,
  X,
} from "lucide-react";

export function ApiSettingsSection({
  initialConfig,
  saveApiConfig,
}: {
  initialConfig: ApiConfig;
  saveApiConfig: (config: ApiConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<ApiConfig>(initialConfig);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);

  function updateField<K extends keyof ApiConfig>(key: K, value: ApiConfig[K]) {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setResult(null);
  }

  function updateEndpoint(key: keyof ApiConfig["endpoints"], value: boolean) {
    setConfig((prev) => ({
      ...prev,
      endpoints: { ...prev.endpoints, [key]: value },
    }));
    setResult(null);
  }

  function handleSave() {
    startTransition(async () => {
      const res = await saveApiConfig(config);
      setResult(res.error ? { ok: false, error: res.error } : { ok: true });
    });
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            API-Schnittstelle
          </CardTitle>
          <p className="text-sm text-muted-foreground">
            Konfiguriere die externe API-Schnittstelle für Drittanbieter-Integrationen.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Status badge */}
          {config.enabled ? (
            <Badge className="bg-green-500/10 text-green-400 border-green-500/30 w-fit">
              Aktiv
            </Badge>
          ) : (
            <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/30 w-fit">
              Deaktiviert
            </Badge>
          )}

          {/* Master toggle */}
          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div className="space-y-0.5">
              <Label className="text-sm font-medium">API aktivieren</Label>
              <p className="text-xs text-muted-foreground">
                Aktiviert die externe API-Schnittstelle.
              </p>
            </div>
            <Switch
              checked={config.enabled}
              onCheckedChange={(v) => updateField("enabled", v)}
            />
          </div>

          {/* API Key */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">API Key</Label>
            <Input
              type="text"
              value={config.api_key}
              onChange={(e) => updateField("api_key", e.target.value)}
              placeholder="API Key eingeben"
              className="font-mono"
            />
          </div>

          {/* API Token */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">API Token</Label>
            <Input
              type="text"
              value={config.api_token}
              onChange={(e) => updateField("api_token", e.target.value)}
              placeholder="API Token eingeben"
              className="font-mono"
            />
          </div>

          {/* Endpoint toggles */}
          <div className="space-y-3">
            <Label className="text-xs text-muted-foreground">Endpunkte</Label>
            <div className="grid gap-3 sm:grid-cols-1">
              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <div className="space-y-0.5">
                  <p className="text-sm font-medium">Events</p>
                  <p className="text-xs text-muted-foreground">/api/public/events</p>
                </div>
                <Switch
                  checked={config.endpoints.events}
                  onCheckedChange={(v) => updateEndpoint("events", v)}
                />
              </div>
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Notizen</Label>
            <Textarea
              value={config.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              placeholder="Interne Notizen zur API-Konfiguration..."
              rows={3}
            />
          </div>

          {/* Active endpoints summary */}
          {config.enabled && (
            <div className="flex flex-wrap gap-2">
              {config.endpoints.events && (
                <Badge className="bg-green-500/10 text-green-400 border-green-500/30">
                  Events aktiv
                </Badge>
              )}
              {!config.endpoints.events && (
                <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/30">
                  Keine Endpunkte aktiviert
                </Badge>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Save */}
      <div className="flex items-center gap-3">
        <Button onClick={handleSave} disabled={isPending} size="sm">
          {isPending ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-1 h-4 w-4" />
          )}
          API-Einstellungen Speichern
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
    </>
  );
}

export default ApiSettingsSection;
