"use client";

import { useEffect, useRef, useState } from "react";
import JsonObjectBuilder from "@/components/admin/props/json-object-builder";
import { useMediaPicker } from "@/components/admin/media/use-media-picker";
import { captureVideoFrame, uploadThumbnail } from "@/components/admin/media/video-thumbnail";
import { flatGroupChildKeys, humanizeKey } from "@/lib/page-builder/props-schema";
import type { BuilderPropsSchema, PropSchemaEntry } from "@/lib/page-builder/types";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp, Image as ImageIcon, Plus, Trash2 } from "lucide-react";

// ---------------------------------------------------------------------------
// DER Feld-Renderer. Einzige Stelle im Repo, die entscheidet, wie ein Feld
// eines `PropSchemaEntry`-Typs aussieht — benutzt vom Admin-Props-Panel
// (/admin/seiten, /admin/pagebuilder/props, /admin/components, Inline-Edit)
// und vom Page-Builder-Inspector.
//
// Zwei getrennte Editoren mit je EIGENEM Schema-Typ hatten sich auseinander
// entwickelt: der Marker `flat` war nur einem von beiden bekannt, der andere
// hat die Werte verschachtelt geschrieben (`props[gruppe][feld]`) — Props, die
// die Komponente nie liest. Stiller Datenverlust. Deshalb:
//
//   * Es gibt genau einen Schema-Typ: `PropSchemaEntry` aus
//     lib/page-builder/types.ts. Kein lokaler Zweitentwurf.
//   * `flat` wird HIER aufgelöst, rekursiv auf jeder Ebene — nicht im
//     Aufrufer. Solange die Auflösung beim Aufrufer sitzt, divergiert sie.
//   * Der Renderer entscheidet NICHT, wohin gespeichert wird. Er meldet
//     `onChange(key, value)` relativ zu dem `values`-Objekt, das er bekommen
//     hat. Seiten-Props, Komponenten-Defaults und Instanz-Overrides haben
//     unterschiedliche Semantik; das bleibt Sache des Aufrufers.
// ---------------------------------------------------------------------------

const INPUT = "h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs";
const TEXTAREA = "min-h-20 w-full resize-y rounded-md border border-input bg-background px-2.5 py-2 text-xs leading-relaxed";
const ICON_BUTTON =
  "flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-input text-muted-foreground transition-colors hover:text-foreground";
const VIDEO_FILE = /\.(mp4|webm|mov|avi|mkv)(\?|$)/i;

type Values = Record<string, unknown>;

/**
 * Zugriff auf die Geschwisterfelder derselben Ebene. Genau ein Feldtyp braucht
 * das: `video` schreibt nach der Auswahl automatisch ein Thumbnail in das
 * `*thumb*`-Feld daneben.
 */
type Siblings = { values: Values; set: (key: string, value: unknown) => void };

function isRecord(value: unknown): value is Values {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Nur String und Zahl werden angezeigt. Ein Objekt in einem Textfeld ist ein
 *  Daten-/Schemafehler — es als JSON-String zu rendern hat es beim ersten
 *  Tastendruck durch genau diesen String ersetzt. */
function asText(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number") return String(value);
  return "";
}

function toStringList(value: unknown): string[] {
  return Array.isArray(value) ? value.map((item) => (typeof item === "string" ? item : String(item ?? ""))) : [];
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * Ein neuer Repeater-Eintrag, aus den deklarierten Defaults gesät. `{}` würde
 * eine Karte leerer Eingaben zeigen, deren Keys die Komponente nach dem
 * Speichern womöglich gar nicht kennt.
 */
function emptyItem(schema: BuilderPropsSchema): Values {
  const item: Values = {};
  for (const [key, def] of Object.entries(schema)) {
    if (def.defaultValue !== undefined) item[key] = def.defaultValue;
    else if (def.type === "repeater" || def.type === "text_list" || def.type === "image_list") item[key] = [];
    else if (def.type === "group") item[key] = {};
    else if (def.type === "json") item[key] = null;
    else if (def.type === "boolean") item[key] = false;
    else if (def.type === "number") item[key] = null;
    else item[key] = "";
  }
  return item;
}

/**
 * Der Key-Badge steht neben dem Label. Ist das Label nur der humanisierte Key
 * („lead" → „Lead"), stünde dasselbe Wort zweimal — dann weglassen.
 */
function keyBadgeAddsInfo(label: string, key: string) {
  return label.replace(/\s+/g, "").toLowerCase() !== key.toLowerCase();
}

function isInherited(current: unknown, inherited: unknown): boolean {
  if (current === undefined || current === null) return true;
  return JSON.stringify(current) === JSON.stringify(inherited);
}

// ── Liste ───────────────────────────────────────────────────────────────────

export type PropFieldsProps = {
  schema: BuilderPropsSchema;
  values: Values;
  /** Meldet eine Änderung relativ zu `values`. Das WOHIN bleibt beim Aufrufer. */
  onChange: (key: string, value: unknown) => void;
  /**
   * Admin-Panel-Chrome: Akkordeon (genau ein Feld offen), override/inherited-
   * Badge und Reset. Der Builder-Inspector zeigt seine wenigen Felder lieber
   * alle offen.
   */
  collapsible?: boolean;
  /** Vergleichswert für den override/inherited-Badge (zuletzt gespeicherter Stand). */
  inheritedValues?: Values;
  onReset?: (key: string) => void;
  /** Welches Feld gerade offen ist — daran hängt die gruppengenaue Vorschau. */
  onOpenKeyChange?: (key: string | null) => void;
  /**
   * Keys aus `values` ohne Schema-Eintrag trotzdem zeigen (als JSON). Sonst
   * verschwinden nicht schematisierte Props still aus dem Editor.
   */
  includeValueKeys?: boolean;
  className?: string;
};

export default function PropFields({
  schema,
  values,
  onChange,
  collapsible = false,
  inheritedValues,
  onReset,
  onOpenKeyChange,
  includeValueKeys = false,
  className,
}: PropFieldsProps) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const toggleKey = (key: string) => {
    const next = openKey === key ? null : key;
    setOpenKey(next);
    // Nach dem Render melden — sonst setState während des Renders des Elters.
    if (onOpenKeyChange) queueMicrotask(() => onOpenKeyChange(next));
  };

  const claimed = flatGroupChildKeys(schema);
  const keys = Array.from(
    new Set([...Object.keys(schema), ...(includeValueKeys ? Object.keys(values) : [])]),
  ).filter((key) => !claimed.has(key));

  // jsonb verliert die Schreibreihenfolge der Keys (Postgres sortiert nach
  // Länge, dann alphabetisch). Allein `order` entscheidet, was oben steht.
  const orderOf = (key: string) => schema[key]?.order ?? Number.MAX_SAFE_INTEGER;
  const sorted = [...keys].sort((a, b) => orderOf(a) - orderOf(b) || a.localeCompare(b, "de"));
  const mainKeys = sorted.filter((key) => !schema[key]?.advanced);
  const advancedKeys = sorted.filter((key) => schema[key]?.advanced);

  const siblings: Siblings = { values, set: onChange };

  const renderKey = (key: string) => {
    const definition: PropSchemaEntry = schema[key] ?? { type: "json", label: humanizeKey(key) };

    // `flat`: reine Anzeigegruppe, die Werte der Unterfelder liegen auf DIESER
    // Ebene. Also dieselben `values`/`onChange` durchreichen — rekursiv, damit
    // es auf jeder Tiefe gilt und nicht nur ganz oben.
    if (definition.type === "group" && definition.flat) {
      const body = (
        <PropFields
          schema={definition.schema ?? {}}
          values={values}
          onChange={onChange}
          className="gap-2"
        />
      );
      if (!collapsible) {
        return (
          <div key={key} className="space-y-2 rounded-md border border-border/50 p-2.5">
            <div className="text-xs font-medium">{definition.label ?? humanizeKey(key)}</div>
            {body}
          </div>
        );
      }
      return (
        <div key={key} className="rounded-md border border-border/60 bg-muted/10">
          <button
            type="button"
            className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left"
            onClick={() => toggleKey(key)}
          >
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              {definition.label ?? humanizeKey(key)}
            </span>
            <span className="shrink-0 text-xs text-muted-foreground">
              {openKey === key ? "▼" : "▶"}
            </span>
          </button>
          {openKey === key ? (
            <div className="border-t border-border/40 px-3 pb-3 pt-2">{body}</div>
          ) : null}
        </div>
      );
    }

    const control = (
      <FieldControl
        definition={definition}
        value={values[key]}
        onChange={(value) => onChange(key, value)}
        siblings={siblings}
      />
    );

    if (!collapsible) {
      return <Field key={key} fieldKey={key} definition={definition}>{control}</Field>;
    }

    const override = !isInherited(values[key], inheritedValues?.[key]);
    return (
      <Accordion
        key={key}
        fieldKey={key}
        definition={definition}
        isOverride={inheritedValues ? override : true}
        onReset={onReset}
        open={openKey === key}
        onToggle={() => toggleKey(key)}
      >
        {control}
      </Accordion>
    );
  };

  if (sorted.length === 0) {
    return <p className="text-xs text-muted-foreground">Keine Felder definiert.</p>;
  }

  return (
    <div className={cn("flex flex-col gap-2.5", className)}>
      {mainKeys.map(renderKey)}
      {advancedKeys.length > 0 ? (
        <div className="mt-1 rounded-md border border-dashed border-border">
          <button
            type="button"
            onClick={() => setShowAdvanced((value) => !value)}
            aria-expanded={showAdvanced}
            className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <span>
              Erweitert<span className="ml-1.5 opacity-70">({advancedKeys.length})</span>
            </span>
            <span>{showAdvanced ? "▼" : "▶"}</span>
          </button>
          {showAdvanced ? (
            <div className="flex flex-col gap-2.5 border-t border-border/60 p-2">
              {advancedKeys.map(renderKey)}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// ── Feld ────────────────────────────────────────────────────────────────────

function LabelRow({ fieldKey, definition }: { fieldKey: string; definition: PropSchemaEntry }) {
  const label = definition.label ?? humanizeKey(fieldKey);
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="truncate font-medium text-muted-foreground">
        {label}
        {definition.required ? <span className="ml-0.5 text-destructive">*</span> : null}
      </span>
      {keyBadgeAddsInfo(label, fieldKey) ? (
        <code className="shrink-0 rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
          {fieldKey}
        </code>
      ) : null}
    </span>
  );
}

function Field({
  fieldKey,
  definition,
  children,
}: {
  fieldKey: string;
  definition: PropSchemaEntry;
  children: React.ReactNode;
}) {
  // Ein `<label>` reicht Klicks auf leere Stellen an sein erstes Bedienelement
  // weiter. Um ein einzelnes Eingabefeld ist das gewollt; um eine Liste, einen
  // Repeater oder eine Gruppe wäre es ein Fehlklick auf deren ersten Button —
  // und beschriftet ohnehin nichts Bestimmtes.
  const composite =
    definition.type === "group" ||
    definition.type === "repeater" ||
    definition.type === "text_list" ||
    definition.type === "image_list";
  const Wrapper = composite ? "div" : "label";
  return (
    <Wrapper className="grid gap-1 text-xs">
      <LabelRow fieldKey={fieldKey} definition={definition} />
      {children}
      {definition.description ? (
        <span className="text-[11px] text-muted-foreground">{definition.description}</span>
      ) : null}
    </Wrapper>
  );
}

function Accordion({
  fieldKey,
  definition,
  isOverride,
  onReset,
  open,
  onToggle,
  children,
}: {
  fieldKey: string;
  definition: PropSchemaEntry;
  isOverride: boolean;
  onReset?: (key: string) => void;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-md border transition-colors",
        isOverride
          ? "border-l-2 border-l-primary border-y-border border-r-border bg-primary/5"
          : "border-border bg-transparent opacity-80",
      )}
    >
      <div
        role="button"
        tabIndex={0}
        className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2.5 text-left text-xs"
        onClick={onToggle}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onToggle();
          }
        }}
      >
        <div className="flex min-w-0 flex-col gap-0.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <LabelRow fieldKey={fieldKey} definition={definition} />
            {isOverride ? (
              <span className="shrink-0 rounded bg-primary/10 px-1 py-0.5 text-[10px] font-medium text-primary">
                override
              </span>
            ) : (
              <span className="shrink-0 rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground">
                inherited
              </span>
            )}
          </div>
          {/* Hilfetext am Label, nicht erst im aufgeklappten Feld — sonst sieht
              ihn nur, wer ohnehin schon weiß, was das Feld tut. */}
          {definition.description ? (
            <p className="truncate text-[11px] leading-snug text-muted-foreground">
              {definition.description}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {isOverride && onReset ? (
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation();
                onReset(fieldKey);
              }}
              className="h-5 rounded-md border border-input px-1.5 text-[10px] hover:bg-accent"
            >
              Reset
            </button>
          ) : null}
          <span className="text-xs text-muted-foreground">{open ? "▼" : "▶"}</span>
        </div>
      </div>
      {open ? <div className="border-t border-border/60 px-3 pb-3 pt-2">{children}</div> : null}
    </div>
  );
}

// ── Das eigentliche Widget pro Typ ──────────────────────────────────────────

function FieldControl({
  definition,
  value,
  onChange,
  siblings,
}: {
  definition: PropSchemaEntry;
  value: unknown;
  onChange: (value: unknown) => void;
  siblings?: Siblings;
}) {
  const mediaPicker = useMediaPicker();
  // Das Thumbnail kommt erst nach dem Upload zurück, da ist der Wert dieses
  // Renders schon veraltet. Über den Ref schreibt der Callback ins aktuelle
  // Geschwisterfeld statt die gerade gesetzte Video-URL zu überschreiben.
  const siblingSet = useRef(siblings?.set);
  useEffect(() => {
    siblingSet.current = siblings?.set;
  });

  const current = value ?? definition.defaultValue;

  switch (definition.type) {
    case "boolean":
      return (
        <label className="flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            className="h-3.5 w-3.5"
            checked={Boolean(current)}
            onChange={(event) => onChange(event.target.checked)}
          />
          <span className="text-muted-foreground">{current ? "ja" : "nein"}</span>
        </label>
      );

    case "number":
      return <NumberField value={current} onChange={onChange} />;

    case "select":
      return (
        <select
          className={INPUT}
          value={asText(current)}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">— auswählen —</option>
          {definition.options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );

    case "color": {
      const color = asText(current);
      return (
        <div className="flex gap-1.5">
          <input
            type="color"
            className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1"
            value={color.startsWith("#") ? color : "#000000"}
            onChange={(event) => onChange(event.target.value)}
          />
          <input
            className={cn(INPUT, "font-mono")}
            placeholder="#000000"
            value={color}
            onChange={(event) => onChange(event.target.value)}
          />
        </div>
      );
    }

    case "longtext":
      return (
        <textarea
          className={TEXTAREA}
          value={asText(current)}
          onChange={(event) => onChange(event.target.value)}
        />
      );

    case "html": {
      const html = asText(current);
      return (
        <div className="flex flex-col gap-1.5">
          <textarea
            className={cn(TEXTAREA, "font-mono")}
            placeholder="<p>HTML …</p>"
            value={html}
            onChange={(event) => onChange(event.target.value)}
          />
          {html.trim() ? (
            <div className="rounded-md border border-border bg-background p-2">
              <p className="mb-1 text-[10px] font-medium text-muted-foreground">Vorschau:</p>
              <div
                className="prose prose-sm max-w-none text-xs"
                dangerouslySetInnerHTML={{ __html: html }}
              />
            </div>
          ) : null}
        </div>
      );
    }

    case "link": {
      // `link` ist für Props gedacht, die die Komponente als OBJEKT liest
      // (`{href, label, newTab}`) — nicht für eine blanke URL-Zeichenkette.
      // Steht im Schema `link`, obwohl die Komponente einen String erwartet,
      // schrieb dieses Widget das Objekt in die String-Prop und die Seite ist
      // beim Rendern abgestürzt. Ein vorhandener String wird deshalb als
      // `href` übernommen statt verworfen; für reine URL-Felder ist `text`
      // der richtige Typ.
      const link = isRecord(current)
        ? current
        : typeof current === "string" && current
          ? { href: current }
          : {};
      const patch = (next: Values) => onChange({ ...link, ...next });
      return (
        <div className="flex flex-col gap-1.5">
          <input
            className={INPUT}
            placeholder="https://… oder /pfad"
            value={asText(link.href)}
            onChange={(event) => patch({ href: event.target.value })}
          />
          <input
            className={INPUT}
            placeholder="Beschriftung"
            value={asText(link.label)}
            onChange={(event) => patch({ label: event.target.value })}
          />
          <label className="flex items-center gap-2 text-[11px] text-muted-foreground">
            <input
              type="checkbox"
              className="h-3.5 w-3.5"
              checked={Boolean(link.newTab)}
              onChange={(event) => patch({ newTab: event.target.checked })}
            />
            In neuem Tab öffnen
          </label>
        </div>
      );
    }

    case "text_list": {
      const items = toStringList(current);
      return (
        <ListEditor
          items={items}
          onChange={onChange}
          renderInput={(item, set) => (
            <input className={INPUT} value={item} onChange={(event) => set(event.target.value)} />
          )}
        />
      );
    }

    case "image_list": {
      const items = toStringList(current);
      return (
        <ListEditor
          items={items}
          onChange={onChange}
          onAppendMedia={() =>
            mediaPicker.open({
              mode: "image",
              onSelect: (url) => onChange([...items, url]),
            })
          }
          renderInput={(item, set) => (
            <div className="flex min-w-0 flex-1 items-center gap-1.5">
              {item ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item}
                  alt=""
                  className="h-8 w-8 shrink-0 rounded border border-border/60 object-cover"
                />
              ) : (
                <div className="h-8 w-8 shrink-0 rounded border border-border/60 bg-muted" />
              )}
              <input className={INPUT} value={item} onChange={(event) => set(event.target.value)} />
              <button
                type="button"
                title="Aus Mediathek wählen"
                className={ICON_BUTTON}
                onClick={() => mediaPicker.open({ mode: "image", onSelect: set })}
              >
                <ImageIcon className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        />
      );
    }

    case "image":
    case "video": {
      const isVideo = definition.type === "video";
      const url = asText(current);
      return (
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-1.5">
            <input
              className={INPUT}
              placeholder={isVideo ? "https://… oder /pfad/zum/video.mp4" : "https://… oder /pfad/zum/bild"}
              value={url}
              onChange={(event) => onChange(event.target.value)}
            />
            <button
              type="button"
              title="Aus Mediathek wählen"
              className={ICON_BUTTON}
              onClick={() =>
                mediaPicker.open({
                  mode: isVideo ? "any" : "image",
                  onSelect: (picked) => {
                    onChange(picked);
                    if (isVideo) void autoThumbnail(picked, siblings?.values, siblingSet);
                  },
                })
              }
            >
              <ImageIcon className="h-3.5 w-3.5" />
            </button>
          </div>
          {!isVideo && url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={url}
              alt=""
              className="h-16 w-auto self-start rounded border border-border object-contain"
              onError={(event) => {
                (event.target as HTMLImageElement).style.display = "none";
              }}
            />
          ) : null}
        </div>
      );
    }

    case "group": {
      // Ohne `schema` ist die Struktur wirklich unbekannt — dann ist der
      // JSON-Baum die ehrliche Antwort. Mit Schema die Felder zeigen, sonst
      // gingen genau die Beschriftungen verloren, die das Schema mitliefert.
      const group = isRecord(current) ? current : {};
      if (!definition.schema || Object.keys(definition.schema).length === 0) {
        return <JsonField value={current ?? {}} onChange={onChange} />;
      }
      return (
        <div className="rounded-md border border-border/50 p-2.5">
          <PropFields
            schema={definition.schema}
            values={group}
            onChange={(childKey, next) => onChange({ ...group, [childKey]: next })}
          />
        </div>
      );
    }

    case "repeater": {
      const items = Array.isArray(current) ? current : [];
      if (!definition.itemSchema || Object.keys(definition.itemSchema).length === 0) {
        return <JsonField value={current ?? []} onChange={onChange} />;
      }
      const itemSchema = definition.itemSchema;
      return (
        <div className="flex flex-col gap-2">
          {items.map((item, index) => (
            <RepeaterItem
              key={index}
              index={index}
              row={isRecord(item) ? item : {}}
              itemSchema={itemSchema}
              itemTitleKey={definition.itemTitleKey}
              onChangeRow={(next) => onChange(items.map((old, i) => (i === index ? next : old)))}
              onRemove={() => onChange(items.filter((_, i) => i !== index))}
              onMove={(to) => onChange(move(items, index, to))}
              isFirst={index === 0}
              isLast={index === items.length - 1}
            />
          ))}
          <button
            type="button"
            className="flex items-center gap-1.5 self-start rounded-md border border-dashed border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:text-foreground"
            onClick={() => onChange([...items, emptyItem(itemSchema)])}
          >
            <Plus className="h-3.5 w-3.5" />
            Eintrag hinzufügen
          </button>
        </div>
      );
    }

    case "json":
      return <JsonField value={current ?? {}} onChange={onChange} />;

    case "text":
      return (
        <input
          className={INPUT}
          value={asText(current)}
          onChange={(event) => onChange(event.target.value)}
        />
      );
  }

  // Erschöpfend: jeder BuilderPropType hat oben einen Zweig. Fällt ein neuer
  // Typ dazu, meldet TypeScript das hier statt still ein Textfeld zu zeigen.
  const exhaustive: never = definition;
  console.error("[prop-fields] unbekannter Feldtyp", exhaustive);
  return null;
}

/**
 * Nach der Videoauswahl ein Standbild als Thumbnail in das `*thumb*`-Feld
 * derselben Ebene schreiben. Einziger Feldtyp, der ein Geschwisterfeld anfasst.
 */
async function autoThumbnail(
  url: string,
  siblingValues: Values | undefined,
  siblingSet: { current?: (key: string, value: unknown) => void },
) {
  if (!VIDEO_FILE.test(url) || !siblingValues) return;
  const thumbKey = Object.keys(siblingValues).find((key) => /thumb/i.test(key));
  if (!thumbKey) return;
  const blob = await captureVideoFrame(url);
  if (!blob) return;
  const thumbUrl = await uploadThumbnail(blob, url.split("/").pop() || "video");
  if (thumbUrl) siblingSet.current?.(thumbKey, thumbUrl);
}

// ── Repeater-Eintrag ────────────────────────────────────────────────────────

const TITLE_FALLBACKS = ["title", "name", "label", "question", "year", "id"];

function RepeaterItem({
  index,
  row,
  itemSchema,
  itemTitleKey,
  onChangeRow,
  onRemove,
  onMove,
  isFirst,
  isLast,
}: {
  index: number;
  row: Values;
  itemSchema: BuilderPropsSchema;
  itemTitleKey?: string;
  onChangeRow: (next: Values) => void;
  onRemove: () => void;
  onMove: (to: number) => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  // Eingeklappt starten: eine Liste aus zehn offenen Einträgen ist der Grund,
  // warum der Editor „voll" wirkt.
  const [open, setOpen] = useState(false);

  const title = [itemTitleKey, ...TITLE_FALLBACKS]
    .filter((key): key is string => Boolean(key))
    .map((key) => row[key])
    .find((value) => typeof value === "string" && value.trim().length > 0) as string | undefined;

  return (
    <div className="rounded-md border border-border/50">
      <div className="flex items-center gap-1.5 px-2.5 py-2">
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-2 text-left text-xs font-medium"
          onClick={() => setOpen((value) => !value)}
        >
          <span className="text-muted-foreground">{open ? "−" : "+"}</span>
          <span className="truncate">{title ? title.slice(0, 60) : `Eintrag ${index + 1}`}</span>
          {title ? (
            <span className="shrink-0 text-[10px] text-muted-foreground opacity-70">{index + 1}</span>
          ) : null}
        </button>
        <button
          type="button"
          title="Nach oben"
          disabled={isFirst}
          className="rounded-md border border-border/60 p-1 text-muted-foreground hover:text-foreground disabled:opacity-40"
          onClick={() => onMove(index - 1)}
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Nach unten"
          disabled={isLast}
          className="rounded-md border border-border/60 p-1 text-muted-foreground hover:text-foreground disabled:opacity-40"
          onClick={() => onMove(index + 1)}
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          title="Eintrag entfernen"
          className="rounded-md border border-border/60 p-1 text-muted-foreground hover:text-destructive"
          onClick={onRemove}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
      {open ? (
        <div className="border-t border-border/50 px-2.5 pb-2.5 pt-2">
          <PropFields
            schema={itemSchema}
            values={row}
            onChange={(fieldKey, value) => onChangeRow({ ...row, [fieldKey]: value })}
            includeValueKeys
          />
        </div>
      ) : null}
    </div>
  );
}

// ── Listen ──────────────────────────────────────────────────────────────────

function ListEditor({
  items,
  onChange,
  onAppendMedia,
  renderInput,
}: {
  items: string[];
  onChange: (next: string[]) => void;
  onAppendMedia?: () => void;
  renderInput: (item: string, set: (value: string) => void) => React.ReactNode;
}) {
  return (
    <div className="space-y-1.5 rounded-md border border-border/60 bg-background/40 p-1.5">
      {items.length === 0 ? (
        <p className="px-1 py-1 text-[11px] text-muted-foreground">Noch keine Einträge.</p>
      ) : (
        items.map((item, index) => (
          <div key={index} className="flex items-center gap-1.5">
            <div className="flex shrink-0 flex-col gap-0.5">
              <button
                type="button"
                title="Nach oben"
                disabled={index === 0}
                onClick={() => onChange(move(items, index, index - 1))}
                className="flex h-3.5 w-5 items-center justify-center rounded text-[9px] text-muted-foreground hover:bg-accent disabled:opacity-30"
              >
                ↑
              </button>
              <button
                type="button"
                title="Nach unten"
                disabled={index === items.length - 1}
                onClick={() => onChange(move(items, index, index + 1))}
                className="flex h-3.5 w-5 items-center justify-center rounded text-[9px] text-muted-foreground hover:bg-accent disabled:opacity-30"
              >
                ↓
              </button>
            </div>
            {renderInput(item, (value) => onChange(items.map((old, i) => (i === index ? value : old))))}
            <button
              type="button"
              title="Entfernen"
              className="flex h-9 w-8 shrink-0 items-center justify-center rounded-md border border-input text-muted-foreground transition-colors hover:text-destructive"
              onClick={() => onChange(items.filter((_, i) => i !== index))}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))
      )}
      <div className="flex gap-1.5">
        <button
          type="button"
          className="flex h-7 items-center gap-1 rounded-md border border-input px-2 text-[11px] transition-colors hover:bg-accent"
          onClick={() => onChange([...items, ""])}
        >
          <Plus className="h-3 w-3" /> Eintrag
        </button>
        {onAppendMedia ? (
          <button
            type="button"
            className="flex h-7 items-center gap-1 rounded-md border border-input px-2 text-[11px] transition-colors hover:bg-accent"
            onClick={onAppendMedia}
          >
            <ImageIcon className="h-3 w-3" /> Mediathek
          </button>
        ) : null}
        {items.length > 0 ? (
          <button
            type="button"
            className="ml-auto h-7 rounded-md px-2 text-[11px] text-muted-foreground transition-colors hover:text-destructive"
            onClick={() => onChange([])}
          >
            Alle entfernen
          </button>
        ) : null}
      </div>
    </div>
  );
}

// ── Entwurfs-Felder ─────────────────────────────────────────────────────────

/**
 * Hält halbfertige Eingaben („", „-", „1e") lokal, statt sie als 0 oder als
 * Rohstring zu speichern. `?? 0` hat beim Leeren des Feldes den bestehenden
 * Wert überschrieben und negative Zahlen unmöglich gemacht.
 */
function NumberField({ value, onChange }: { value: unknown; onChange: (next: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <input
      type="number"
      className={INPUT}
      value={draft ?? (typeof value === "number" ? String(value) : "")}
      onChange={(event) => {
        const raw = event.target.value;
        const parsed = raw.trim() === "" ? Number.NaN : Number(raw);
        if (Number.isFinite(parsed)) {
          setDraft(null);
          onChange(parsed);
        } else {
          setDraft(raw);
        }
      }}
    />
  );
}

/** Hält den Rohtext lokal, damit halbfertiges JSON beim Tippen nicht verworfen wird. */
function JsonField({ value, onChange }: { value: unknown; onChange: (next: unknown) => void }) {
  const serialized = JSON.stringify(value ?? {}, null, 2);
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="grid gap-1">
      <JsonObjectBuilder
        value={draft ?? serialized}
        onChange={(nextRaw) => {
          setDraft(nextRaw);
          const trimmed = nextRaw.trim();
          try {
            onChange(trimmed ? JSON.parse(trimmed) : {});
            setError(null);
            setDraft(null);
          } catch {
            setError("Ungültiges JSON");
          }
        }}
      />
      {error ? <span className="text-[11px] text-destructive">{error}</span> : null}
    </div>
  );
}
