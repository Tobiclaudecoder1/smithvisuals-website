"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2, Monitor, RotateCcw, Save, Sun, Moon, CheckCircle2 } from "lucide-react";
import {
  STYLE_FIELDS,
  styleToCssVars,
  type StyleField,
  type StyleFieldGroup,
  type StyleProps,
} from "@/lib/page-builder/style-props";
import type { SiteTheme } from "@/lib/theme/site-theme";
import { cn } from "@/lib/utils";

const GROUP_LABELS: Record<StyleFieldGroup, string> = {
  colors: "Farben",
  typography: "Typografie",
  spacing: "Ausrichtung & Abstände",
  effects: "Effekte",
};

const GROUPS = Object.keys(GROUP_LABELS) as StyleFieldGroup[];

/** Wo ein Slider steht, solange nichts gesetzt ist (= der globals.css-Default). */
const SLIDER_NEUTRAL: Record<string, number> = {
  fontScale: 1,
  weightShift: 0,
  lineHeight: 1,
  letterSpacing: 0,
  opacity: 1,
};

type Setter = (key: keyof StyleProps, value: unknown) => void;

// ---------------------------------------------------------------------------

function FieldRow({
  field,
  style,
  onChange,
}: {
  field: StyleField;
  style: StyleProps;
  onChange: Setter;
}) {
  const value = (style as Record<string, unknown>)[field.key];
  const isSet = value !== undefined;

  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <Label className="text-sm font-normal text-muted-foreground">
        {field.label}
        {field.unit && field.control === "slider" ? (
          <span className="ml-1 tabular-nums text-xs">
            {typeof value === "number" ? value : SLIDER_NEUTRAL[field.key] ?? 0}
            {field.unit}
          </span>
        ) : null}
      </Label>

      <div className="flex shrink-0 items-center gap-2">
        <Control field={field} value={value} onChange={onChange} />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn("h-7 w-7", !isSet && "invisible")}
          title="Auf Standard zurücksetzen"
          onClick={() => onChange(field.key, undefined)}
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

function Control({
  field,
  value,
  onChange,
}: {
  field: StyleField;
  value: unknown;
  onChange: Setter;
}) {
  switch (field.control) {
    case "color": {
      const text = typeof value === "string" ? value : "";
      return (
        <div className="flex items-center gap-1.5">
          <input
            type="color"
            aria-label={field.label}
            // Nur Hex ist für <input type="color"> ein gültiger Wert; hsl()/token:
            // aus dem Textfeld daneben zeigt der Swatch dann als Schwarz an.
            value={/^#[0-9a-f]{6}$/i.test(text) ? text : "#000000"}
            onChange={(e) => onChange(field.key, e.target.value)}
            className="h-8 w-8 cursor-pointer rounded border border-border bg-transparent p-0.5"
          />
          <Input
            value={text}
            placeholder="Standard"
            onChange={(e) => onChange(field.key, e.target.value || undefined)}
            className="h-8 w-36 font-mono text-xs"
          />
        </div>
      );
    }

    case "select":
      return (
        <Select
          value={typeof value === "string" ? value : undefined}
          onValueChange={(v) => onChange(field.key, v)}
        >
          <SelectTrigger className="h-8 w-44 text-sm">
            <SelectValue placeholder="Standard" />
          </SelectTrigger>
          <SelectContent>
            {field.options?.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      );

    case "slider":
      return (
        <input
          type="range"
          aria-label={field.label}
          min={field.min}
          max={field.max}
          step={field.step}
          value={typeof value === "number" ? value : SLIDER_NEUTRAL[field.key] ?? field.min ?? 0}
          onChange={(e) => onChange(field.key, Number(e.target.value))}
          className="w-44 accent-primary"
        />
      );

    case "toggle":
      return (
        <Switch
          checked={value === true}
          onCheckedChange={(checked) => onChange(field.key, checked || undefined)}
        />
      );

    case "number":
      return (
        <Input
          type="number"
          aria-label={field.label}
          min={field.min}
          max={field.max}
          step={field.step}
          value={typeof value === "number" ? value : ""}
          placeholder="—"
          onChange={(e) =>
            onChange(field.key, e.target.value === "" ? undefined : Number(e.target.value))
          }
          className="h-8 w-24 text-sm"
        />
      );
  }
}

// ---------------------------------------------------------------------------

/** Kontrollkasten: Überschrift, Fließtext, gedämpfter Text, Akzent-Knopf. */
function Preview({ style, dark }: { style: StyleProps; dark: boolean }) {
  return (
    <div className={dark ? "dark" : undefined}>
      <div
        style={styleToCssVars(style)}
        className="rounded-md border border-border bg-background p-6 text-foreground"
      >
        <h3 className="text-2xl font-bold">Überschrift der Seite</h3>
        <p className="mt-2 text-base">
          Fließtext, wie er auf der öffentlichen Seite erscheint — ein Satz reicht, um
          Größe, Laufweite und Kontrast zu beurteilen.
        </p>
        <p className="mt-1 text-sm text-muted-foreground">
          Gedämpfter Text für Bildunterschriften und Metadaten.
        </p>
        <button
          type="button"
          className="mt-4 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Akzent-Knopf
        </button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

export default function ThemeEditor({
  initialTheme,
  saveTheme,
}: {
  initialTheme: SiteTheme;
  saveTheme: (theme: SiteTheme) => Promise<{ error: string | null }>;
}) {
  const [theme, setTheme] = useState<SiteTheme>(initialTheme);
  /** Welche Hälfte gerade im Formular hängt — reine UI-Auswahl, nicht gespeichert. */
  const [tab, setTab] = useState<"light" | "dark">("light");
  const [pending, startTransition] = useTransition();
  const [status, setStatus] = useState<{ error: string | null } | null>(null);

  const setField: Setter = (key, value) => {
    setStatus(null);
    setTheme((prev) => {
      const next = { ...prev[tab] } as Record<string, unknown>;
      if (value === undefined) delete next[key];
      else next[key] = value;
      return { ...prev, [tab]: next as StyleProps };
    });
  };

  const handleSave = () => {
    startTransition(async () => setStatus(await saveTheme(theme)));
  };

  const style = theme[tab];
  /** Bei "light"/"dark" ist die jeweils andere Hälfte auf der Seite wirkungslos. */
  const tabIsLive = theme.mode === "system" || theme.mode === tab;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Modus der Seite</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["light", "Immer hell", Sun],
                ["dark", "Immer dunkel", Moon],
                ["system", "Nach System", Monitor],
              ] as const
            ).map(([value, label, Icon]) => (
              <Button
                key={value}
                type="button"
                variant={theme.mode === value ? "default" : "outline"}
                onClick={() => {
                  setStatus(null);
                  setTheme((prev) => ({ ...prev, mode: value }));
                  if (value !== "system") setTab(value);
                }}
              >
                <Icon className="mr-2 h-4 w-4" />
                {label}
              </Button>
            ))}
          </div>
          <p className="text-sm text-muted-foreground">
            Gilt für die öffentliche Seite <strong>und</strong> den Admin-Bereich. „Nach
            System“ folgt der Einstellung des Besuchers, es gibt keinen Umschalter auf der
            Seite. Der Dunkelmodus war bisher abgeschaltet und ist noch nicht auf allen
            Seiten geprüft — vor dem Umstellen einmal durchklicken.
          </p>
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={(v) => setTab(v as "light" | "dark")}>
        <TabsList>
          <TabsTrigger value="light">
            <Sun className="mr-1.5 h-4 w-4" /> Hell
          </TabsTrigger>
          <TabsTrigger value="dark">
            <Moon className="mr-1.5 h-4 w-4" /> Dunkel
          </TabsTrigger>
        </TabsList>

        {/* Nur ein Panel: `tab` steuert, welche Hälfte des Themes im Formular
            hängt — beide Tabs würden ohnehin dasselbe rendern. */}
        <TabsContent value={tab} className="space-y-6">
          {tabIsLive ? null : (
            <p className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
              Diese Hälfte wirkt gerade nicht — die Seite steht auf „
              {theme.mode === "light" ? "Immer hell" : "Immer dunkel"}“. Werte lassen sich
              trotzdem vorbereiten.
            </p>
          )}
          <Preview style={style} dark={tab === "dark"} />

          <div className="grid gap-4 md:grid-cols-2">
            {GROUPS.map((group) => (
              <Card key={group}>
                <CardHeader>
                  <CardTitle className="text-base">{GROUP_LABELS[group]}</CardTitle>
                </CardHeader>
                <CardContent className="divide-y divide-border">
                  {STYLE_FIELDS.filter((f) => f.group === group).map((field) => (
                    <FieldRow key={field.key} field={field} style={style} onChange={setField} />
                  ))}
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>

      <div className="flex items-center gap-3">
        <Button onClick={handleSave} disabled={pending}>
          {pending ? (
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-2 h-4 w-4" />
          )}
          Theme speichern
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setStatus(null);
            setTheme((prev) => ({ ...prev, [tab]: {} }));
          }}
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          {tab === "light" ? "Hell" : "Dunkel"} zurücksetzen
        </Button>

        {status?.error ? (
          <span className="text-sm text-destructive">{status.error}</span>
        ) : status ? (
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <CheckCircle2 className="h-4 w-4" /> Gespeichert
          </span>
        ) : null}
      </div>
    </div>
  );
}
