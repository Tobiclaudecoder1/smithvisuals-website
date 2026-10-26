"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
  configFromPreset,
  dependentsOf,
  MODULE_GROUP_LABELS,
  MODULE_GROUP_ORDER,
  MODULE_KEYS,
  MODULE_PRESETS,
  MODULES,
  normalizeModuleConfig,
  requiresOf,
  type ModuleConfig,
  type ModuleKey,
  type ModulePresetKey,
} from "@/lib/modules/types";
import type { AuthConfig } from "@/lib/auth/auth-store";
import type { MaintenanceConfig } from "@/lib/maintenance/types";
import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  Bug,
  CalendarDays,
  CheckCircle2,
  ListChecks,
  Loader2,
  Mail,
  Puzzle,
  QrCode,
  Save,
  Shield,
  ShoppingCart,
  Sparkles,
  Users,
  Wrench,
  X,
} from "lucide-react";
import type React from "react";
import { useState, useTransition } from "react";

/* ─── Icons ─── */

// Nur Icon und Farbe leben hier — Label, Beschreibung, Gruppe, Default,
// Sidebar-Zuordnung und Abhängigkeiten stehen in lib/modules/types.ts. Ein
// Modul ohne Eintrag hier verschwindet nicht, es bekommt das Fallback-Icon.
const MODULE_ICONS: Partial<Record<ModuleKey, { icon: React.ReactNode; color: string }>> = {
  blog: { icon: <BookOpen className="h-5 w-5" />, color: "bg-sky-500/15 text-sky-400" },
  testimonials: { icon: <Sparkles className="h-5 w-5" />, color: "bg-amber-500/15 text-amber-400" },
  termine: { icon: <CalendarDays className="h-5 w-5" />, color: "bg-violet-500/15 text-violet-400" },
  events: { icon: <CalendarDays className="h-5 w-5" />, color: "bg-orange-500/15 text-orange-400" },
  quiz: { icon: <ListChecks className="h-5 w-5" />, color: "bg-fuchsia-500/15 text-fuchsia-400" },
  newsletter: { icon: <Mail className="h-5 w-5" />, color: "bg-cyan-500/15 text-cyan-400" },
  shop: { icon: <ShoppingCart className="h-5 w-5" />, color: "bg-lime-500/15 text-lime-400" },
  kunden: { icon: <Users className="h-5 w-5" />, color: "bg-blue-500/15 text-blue-400" },
  qrCodes: { icon: <QrCode className="h-5 w-5" />, color: "bg-slate-500/15 text-slate-400" },
  analytics: { icon: <BarChart3 className="h-5 w-5" />, color: "bg-emerald-500/15 text-emerald-400" },
  bugs: { icon: <Bug className="h-5 w-5" />, color: "bg-red-500/15 text-red-400" },
};

const FALLBACK_ICON = { icon: <Puzzle className="h-5 w-5" />, color: "bg-muted text-foreground" };

/* ─── Modules Section ─── */

export function ModulesSection({
  initialConfig,
  saveModules,
}: {
  initialConfig: ModuleConfig;
  saveModules: (config: ModuleConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<ModuleConfig>(initialConfig);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);
  // Was das letzte Umlegen mitgerissen hat — sonst wirkt eine kaskadierte
  // Abschaltung wie ein Bug.
  const [cascaded, setCascaded] = useState<ModuleKey[]>([]);

  function toggle(key: ModuleKey) {
    setResult(null);
    const turningOff = config[key];
    setCascaded(turningOff ? dependentsOf(key, config) : []);
    setConfig((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      // Einschalten zieht die Abhängigkeiten mit hoch, statt das Modul beim
      // Speichern still wieder auszuschalten.
      if (next[key]) for (const dep of requiresOf(key)) next[dep] = true;
      return normalizeModuleConfig(next);
    });
  }

  function applyPreset(preset: ModulePresetKey) {
    setResult(null);
    setCascaded([]);
    setConfig(configFromPreset(preset));
  }

  function handleSave() {
    startTransition(async () => {
      const res = await saveModules(config);
      setResult(res.error ? { ok: false, error: res.error } : { ok: true });
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          Site Module
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Aktiviere oder deaktiviere Module. Ein deaktiviertes Modul verschwindet
          nicht nur aus der Navigation — seine öffentlichen und Admin-Routen
          antworten mit 404.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="rounded-lg border border-dashed border-border p-4">
          <p className="text-sm font-medium">Vorlage anwenden</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Setzt alle Schalter auf einen Ausgangszustand. Danach einzeln nachjustieren
            und speichern.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(Object.keys(MODULE_PRESETS) as ModulePresetKey[]).map((key) => (
              <Button
                key={key}
                type="button"
                variant="outline"
                size="sm"
                title={MODULE_PRESETS[key].description}
                onClick={() => applyPreset(key)}
              >
                {MODULE_PRESETS[key].label}
              </Button>
            ))}
          </div>
        </div>

        {cascaded.length > 0 && (
          <p className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm">
            Mit abgeschaltet, weil die Grundlage fehlt:{" "}
            {cascaded.map((k) => MODULES[k].label).join(", ")}.
          </p>
        )}

        {MODULE_GROUP_ORDER.map((group) => {
          const keys = MODULE_KEYS.filter((key) => MODULES[key].group === group);
          if (keys.length === 0) return null;

          return (
            <section key={group} className="space-y-3">
              <h4 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                {MODULE_GROUP_LABELS[group]}
              </h4>

              {keys.map((key) => {
                const mod = MODULES[key];
                const { icon, color } = MODULE_ICONS[key] ?? FALLBACK_ICON;
                const requires = requiresOf(key);
                const missing = requires.filter((dep) => !config[dep]);

                return (
                  <div
                    key={key}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border p-4"
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn("mt-0.5 rounded-md p-2", color)}>{icon}</div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium">{mod.label}</p>
                          <Badge
                            className={cn(
                              "text-[10px]",
                              config[key]
                                ? "bg-green-500/20 text-green-400"
                                : "bg-muted text-muted-foreground",
                            )}
                          >
                            {config[key] ? "Aktiv" : "Deaktiviert"}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground">{mod.description}</p>
                        {requires.length > 0 && (
                          <p
                            className={cn(
                              "mt-1 text-xs",
                              missing.length > 0 ? "text-amber-500" : "text-muted-foreground",
                            )}
                          >
                            Braucht: {requires.map((dep) => MODULES[dep].label).join(", ")}
                            {missing.length > 0 ? " — wird beim Einschalten mit aktiviert." : ""}
                          </p>
                        )}
                      </div>
                    </div>
                    <Switch checked={config[key]} onCheckedChange={() => toggle(key)} />
                  </div>
                );
              })}
            </section>
          );
        })}

        <div className="flex items-center gap-3 pt-2">
          <Button onClick={handleSave} disabled={isPending} size="sm">
            {isPending ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-1 h-4 w-4" />
            )}
            Module Speichern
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

/* ─── Auth Section ─── */

export function AuthSection({
  initialConfig,
  saveAuth,
}: {
  initialConfig: AuthConfig;
  saveAuth: (config: AuthConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<AuthConfig>(initialConfig);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);

  function handleSave() {
    startTransition(async () => {
      const res = await saveAuth(config);
      setResult(res.error ? { ok: false, error: res.error } : { ok: true });
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Authentifizierung
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Zugangs- und Registrierungseinstellungen für öffentliche Seiten.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
          <div>
            <p className="font-medium">Registrierung deaktivieren</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Wenn aktiv, werden Registrierungs- und Login-Hinweise auf öffentlichen Seiten ausgeblendet.
            </p>
          </div>
          <Switch
            checked={config.registrationDisabled}
            onCheckedChange={(checked) => {
              setConfig((prev) => ({ ...prev, registrationDisabled: checked }));
              setResult(null);
            }}
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button onClick={handleSave} disabled={isPending} size="sm">
            {isPending ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-1 h-4 w-4" />
            )}
            Speichern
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

/* ─── Maintenance Section ─── */

export function MaintenanceSection({
  initialConfig,
  saveMaintenance,
}: {
  initialConfig: MaintenanceConfig;
  saveMaintenance: (config: MaintenanceConfig) => Promise<{ error: string | null }>;
}) {
  const [config, setConfig] = useState<MaintenanceConfig>(initialConfig);
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<{ ok: boolean; error?: string } | null>(null);

  function handleSave() {
    startTransition(async () => {
      const res = await saveMaintenance(config);
      setResult(res.error ? { ok: false, error: res.error } : { ok: true });
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Wrench className="h-5 w-5" />
          Wartungsmodus
        </CardTitle>
        <p className="text-sm text-muted-foreground">
          Schaltet die öffentliche Seite ab und zeigt allen Besucher:innen die
          Wartungsseite. Eingeloggte Admins können weiterhin alles aufrufen,
          /admin und /auth bleiben erreichbar.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between gap-4 rounded-lg border border-border p-4">
          <div>
            <div className="flex items-center gap-2">
              <p className="font-medium">Wartungsmodus aktiv</p>
              <Badge
                className={cn(
                  "text-[10px]",
                  config.enabled
                    ? "bg-amber-500/20 text-amber-400"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {config.enabled ? "AN" : "AUS"}
              </Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Wenn aktiv, werden alle öffentlichen Routen auf{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                /maintenance
              </code>{" "}
              umgeschrieben. Den Inhalt der Wartungsseite (Titel, Untertitel,
              ETA, Kontakt) kannst du im{" "}
              <Link
                href="/admin/pagebuilder/props"
                className="underline underline-offset-2 hover:text-primary"
              >
                Pagebuilder · Props
              </Link>{" "}
              unter Slug{" "}
              <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                maintenance
              </code>{" "}
              bearbeiten.
            </p>
          </div>
          <Switch
            checked={config.enabled}
            onCheckedChange={(checked) => {
              setConfig({ enabled: checked });
              setResult(null);
            }}
          />
        </div>

        <div className="flex items-center gap-3 pt-2">
          <Button onClick={handleSave} disabled={isPending} size="sm">
            {isPending ? (
              <Loader2 className="mr-1 h-4 w-4 animate-spin" />
            ) : (
              <Save className="mr-1 h-4 w-4" />
            )}
            Speichern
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
