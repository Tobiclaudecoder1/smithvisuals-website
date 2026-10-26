"use client";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  isSupportedColorValue,
  STYLE_FIELDS,
  THEME_COLOR_TOKENS,
  type StyleField,
  type StyleFieldGroup,
  type StyleHover,
  type StyleProps,
} from "@/lib/page-builder/style-props";
import { cn } from "@/lib/utils";
import { ChevronDown, RotateCcw } from "lucide-react";

const INPUT = "h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs";
const LABEL = "text-xs font-medium text-muted-foreground";

/**
 * Ein Bedienelement. `StyleField` erfüllt das bereits; der Hover-Block baut sich
 * die vier Einträge selbst, weil `hover` bewusst nicht in STYLE_FIELDS steht.
 */
type Control = Pick<StyleField, "label" | "control" | "options" | "min" | "max" | "step" | "unit"> & {
  /** Slider-Stellung, wenn weder gesetzt noch geerbt (1 = neutral bei Multiplikatoren). */
  neutral?: number;
};

const GROUPS: Array<[StyleFieldGroup, string]> = [
  ["colors", "Farben"],
  ["typography", "Typografie"],
  ["spacing", "Abstände & Ausrichtung"],
  ["effects", "Effekte"],
];

const NEUTRAL: Partial<Record<keyof StyleProps, number>> = {
  fontScale: 1,
  weightShift: 0,
  lineHeight: 1,
  letterSpacing: 0,
  opacity: 1,
};

const HOVER_CONTROLS: Array<[keyof StyleHover, Control]> = [
  ["bg", { label: "Hover: Hintergrund", control: "color" }],
  ["text", { label: "Hover: Textfarbe", control: "color" }],
  ["opacity", { label: "Hover: Deckkraft", control: "slider", min: 0, max: 1, step: 0.05, neutral: 1 }],
  ["scale", { label: "Hover: Skalierung", control: "slider", min: 0.5, max: 2, step: 0.05, unit: "×", neutral: 1 }],
];

type StyleEditorProps = {
  value: StyleProps;
  /** Aufgelöste Kette der Eltern — nur für Platzhalter und den „geerbt"-Hinweis. */
  inherited: StyleProps;
  /** Ein Feld auf `undefined` heißt „Wert entfernen", nicht „leerer Wert". */
  onChange: (patch: Partial<StyleProps>) => void;
};

export default function StyleEditor({ value, inherited, onChange }: StyleEditorProps) {
  return (
    <div className="space-y-2">
      {GROUPS.map(([group, label]) => (
        <Group key={group} label={label} defaultOpen={group === "colors"}>
          {STYLE_FIELDS.filter((field) => field.group === group).map((field) => (
            <Row
              key={field.key}
              control={{ ...field, neutral: NEUTRAL[field.key] }}
              value={value[field.key]}
              inherited={inherited[field.key]}
              onChange={(next) => onChange({ [field.key]: next } as Partial<StyleProps>)}
            />
          ))}
          {group === "effects" ? (
            <HoverBlock hover={value.hover} inherited={inherited.hover} onChange={onChange} />
          ) : null}
        </Group>
      ))}
    </div>
  );
}

function HoverBlock({
  hover,
  inherited,
  onChange,
}: {
  hover: StyleHover | undefined;
  inherited: StyleHover | undefined;
  onChange: StyleEditorProps["onChange"];
}) {
  const current = hover ?? {};
  return (
    <>
      {HOVER_CONTROLS.map(([key, control]) => (
        <Row
          key={key}
          control={control}
          value={current[key]}
          inherited={inherited?.[key]}
          onChange={(next) => {
            const merged: Record<string, unknown> = { ...current };
            if (next === undefined) delete merged[key];
            else merged[key] = next;
            // Leeres Hover-Objekt ganz entfernen, sonst erbt nichts mehr durch.
            onChange({ hover: Object.keys(merged).length > 0 ? (merged as StyleHover) : undefined });
          }}
        />
      ))}
    </>
  );
}

// ── Zeile: Label + Zurücksetzen/„geerbt" + Bedienelement ────────────────────

type RowProps = {
  control: Control;
  value: unknown;
  inherited: unknown;
  onChange: (next: string | number | boolean | undefined) => void;
};

function Row({ control, value, inherited, onChange }: RowProps) {
  const isSet = value !== undefined;
  return (
    <div className={cn("grid gap-1 py-0.5", isSet && "border-l-2 border-primary/60 pl-2")}>
      <div className="flex items-center justify-between gap-2">
        <span className={cn(LABEL, isSet && "text-foreground")}>{control.label}</span>
        {isSet ? (
          <button
            type="button"
            title="Zurücksetzen (erbt wieder)"
            aria-label="Zurücksetzen"
            onClick={() => onChange(undefined)}
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:text-destructive"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        ) : inherited !== undefined ? (
          <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground/70">
            geerbt
          </span>
        ) : null}
      </div>
      <FieldControl control={control} value={value} inherited={inherited} onChange={onChange} />
    </div>
  );
}

function FieldControl({ control, value, inherited, onChange }: RowProps) {
  const inheritedText = inherited === undefined ? "" : String(inherited);

  if (control.control === "color") {
    const current = typeof value === "string" ? value : "";
    return (
      <div className="grid gap-1.5">
        <div className="flex flex-wrap gap-1">
          {THEME_COLOR_TOKENS.map((token) => (
            <button
              key={token.key}
              type="button"
              title={token.label}
              aria-label={token.label}
              onClick={() => onChange(`token:${token.key}`)}
              style={{ backgroundColor: `var(${token.cssVar})` }}
              className={cn(
                "h-5 w-5 rounded-full border border-border transition-transform hover:scale-110",
                current === `token:${token.key}` && "ring-2 ring-primary ring-offset-1",
              )}
            />
          ))}
        </div>
        <div className="flex gap-1.5">
          <input
            type="color"
            aria-label={`${control.label}: Farbwähler`}
            className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1"
            value={/^#[0-9a-f]{6}$/i.test(current) ? current : "#000000"}
            onChange={(event) => onChange(event.target.value)}
          />
          <input
            className={INPUT}
            aria-label={control.label}
            placeholder={inheritedText || "#000000"}
            value={current}
            onChange={(event) => onChange(event.target.value || undefined)}
          />
        </div>
        {/* Erlaubt sind Hex, rgb()/hsl(), benannte Farben („red"), var(--x)
            und die Theme-Tokens — alles andere verwirft sanitizeStyleProps()
            beim Speichern, das muss hier sichtbar sein statt still zu passieren. */}
        {current && !isSupportedColorValue(current) ? (
          <span className="text-[11px] text-destructive">
            Kein gültiger Farbwert — wird beim Speichern verworfen.
          </span>
        ) : null}
      </div>
    );
  }

  if (control.control === "select") {
    const inheritedLabel = control.options?.find((option) => option.value === inherited)?.label;
    return (
      <select
        className={INPUT}
        aria-label={control.label}
        value={typeof value === "string" ? value : ""}
        onChange={(event) => onChange(event.target.value || undefined)}
      >
        <option value="">{inheritedLabel ? `geerbt: ${inheritedLabel}` : "—"}</option>
        {control.options?.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    );
  }

  if (control.control === "slider") {
    const shown =
      typeof value === "number"
        ? value
        : typeof inherited === "number"
          ? inherited
          : (control.neutral ?? control.min ?? 0);
    return (
      <div className="flex items-center gap-2">
        <input
          type="range"
          aria-label={control.label}
          min={control.min}
          max={control.max}
          step={control.step}
          value={shown}
          onChange={(event) => onChange(Number(event.target.value))}
          className={cn("w-full", value === undefined && "opacity-60")}
        />
        <span
          className={cn(
            "w-12 shrink-0 text-right text-[11px] tabular-nums",
            value === undefined ? "text-muted-foreground/60" : "text-foreground",
          )}
        >
          {shown}
          {control.unit ?? ""}
        </span>
      </div>
    );
  }

  if (control.control === "toggle") {
    const checked =
      typeof value === "boolean" ? value : typeof inherited === "boolean" ? inherited : false;
    return (
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          className={cn("h-3.5 w-3.5", value === undefined && "opacity-60")}
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className={value === undefined ? "text-muted-foreground" : undefined}>
          {checked ? "an" : "aus"}
        </span>
      </label>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <input
        type="number"
        className={INPUT}
        aria-label={control.label}
        min={control.min}
        max={control.max}
        step={control.step}
        placeholder={inheritedText || "—"}
        value={typeof value === "number" ? String(value) : ""}
        onChange={(event) =>
          onChange(event.target.value === "" ? undefined : Number(event.target.value))
        }
      />
      {control.unit ? (
        <span className="shrink-0 text-[11px] text-muted-foreground">{control.unit}</span>
      ) : null}
    </div>
  );
}

/**
 * Aufklappbare Gruppe des Inspectors. Liegt hier statt in inspector-panel.tsx,
 * damit beide sie benutzen können, ohne dass ein Import-Zyklus entsteht.
 */
export function Group({
  label,
  defaultOpen = true,
  children,
}: {
  label: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="rounded-lg border border-border/50 bg-muted/20">
      <CollapsibleTrigger className="group/g flex w-full items-center justify-between px-2.5 py-2 text-left">
        <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-muted-foreground transition-transform",
            "group-data-[state=open]/g:rotate-180",
          )}
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className="space-y-2 px-2.5 pb-2.5">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  );
}
