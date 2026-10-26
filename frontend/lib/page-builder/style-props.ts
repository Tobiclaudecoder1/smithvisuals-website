/**
 * Single Source of Truth der generischen Style-Schicht des Page-Builders.
 *
 * Kernidee: Tailwind v4 nutzt in diesem Repo `@theme inline` (app/globals.css
 * ab Zeile 103). `text-foreground` kompiliert damit zu `color:var(--foreground)`
 * und `text-3xl` zu `font-size:var(--text-3xl)`. Überschreiben wir diese
 * Variablen in einem gescopeten CSS-Block, schlägt das auf alle Kind-Elemente
 * durch — ohne dass eine der Default-Komponenten unter
 * `components/pagebuilder/default-components/` angefasst werden muss. Die
 * interne Hierarchie einer Komponente (großer Titel, gedämpfter Subtitle,
 * farbiger Akzent) bleibt erhalten, sie wird nur umgefärbt/skaliert.
 *
 * Kein "use client": die Datei muss im Server- (Runtime-CSS) und im
 * Client-Kontext (Editor) importierbar sein. Deshalb nur Typ-Imports aus React.
 */
import type { CSSProperties } from "react";

// ---------------------------------------------------------------------------
// 1. Typ
// ---------------------------------------------------------------------------

export type StyleFontFamily = "body" | "heading" | "serif" | "mono";
export type StyleAlign = "left" | "center" | "right";
export type StyleShadow = "none" | "sm" | "md" | "lg" | "xl" | "2xl" | "inner";

export type StyleHover = {
  bg?: string;
  text?: string;
  opacity?: number;
  scale?: number;
};

/**
 * Farbwerte sind entweder eine CSS-Farbe („#1a1a1a", „rgb(0 0 0)") oder eine
 * Theme-Referenz („token:primary" → `var(--primary)`).
 */
export type StyleProps = {
  // Farben
  text?: string;
  muted?: string;
  heading?: string;
  accent?: string;
  bg?: string;
  border?: string;

  // Typografie
  fontFamily?: StyleFontFamily;
  /** Multiplikator für alle --text-* Stufen, sinnvoll 0.75 – 2. */
  fontScale?: number;
  /** Verschiebt alle Schriftgewichte um n*100, -2 … 2. */
  weightShift?: number;
  italic?: boolean;
  underline?: boolean;
  uppercase?: boolean;
  /** Multiplikator für alle --leading-* Stufen, 0.8 – 1.6. */
  lineHeight?: number;
  /** Additiver em-Offset auf alle --tracking-* Stufen, -0.05 – 0.3. */
  letterSpacing?: number;

  // Ausrichtung & Abstände (px)
  align?: StyleAlign;
  paddingX?: number;
  paddingY?: number;
  marginY?: number;
  paddingXMobile?: number;
  paddingYMobile?: number;
  marginYMobile?: number;

  // Effekte
  radius?: number;
  shadow?: StyleShadow;
  /** 0 – 1 */
  opacity?: number;
  borderWidth?: number;
  hover?: StyleHover;
};

export const EMPTY_STYLE: StyleProps = {};

// ---------------------------------------------------------------------------
// 2. Theme-Farben
// ---------------------------------------------------------------------------

/**
 * Die im Editor anklickbaren Theme-Farben. Abgeleitet aus dem `@theme inline`
 * Block in app/globals.css, aber bewusst nur die sinnvoll wählbaren —
 * Chart- und Sidebar-Tokens gehören nicht in einen Seiten-Editor.
 */
export const THEME_COLOR_TOKENS = [
  { key: "background", label: "Hintergrund", cssVar: "--background" },
  { key: "foreground", label: "Textfarbe", cssVar: "--foreground" },
  { key: "primary", label: "Primär", cssVar: "--primary" },
  { key: "primary-foreground", label: "Primär (Schrift)", cssVar: "--primary-foreground" },
  { key: "secondary", label: "Sekundär", cssVar: "--secondary" },
  { key: "muted", label: "Gedämpft (Fläche)", cssVar: "--muted" },
  { key: "muted-foreground", label: "Gedämpft (Schrift)", cssVar: "--muted-foreground" },
  { key: "accent", label: "Akzent", cssVar: "--accent" },
  { key: "accent-foreground", label: "Akzent (Schrift)", cssVar: "--accent-foreground" },
  { key: "border", label: "Rahmen", cssVar: "--border" },
  { key: "card", label: "Karte", cssVar: "--card" },
  { key: "destructive", label: "Warnung", cssVar: "--destructive" },
] as const satisfies ReadonlyArray<{ key: string; label: string; cssVar: string }>;

export type ThemeColorTokenKey = (typeof THEME_COLOR_TOKENS)[number]["key"];

// ---------------------------------------------------------------------------
// 3. Feld-Metadaten (treiben die Editor-UI; Reihenfolge = Reihenfolge im Editor)
// ---------------------------------------------------------------------------

export type StyleFieldGroup = "colors" | "typography" | "spacing" | "effects";
export type StyleFieldControl = "color" | "select" | "slider" | "toggle" | "number";

export type StyleField = {
  key: keyof StyleProps;
  group: StyleFieldGroup;
  label: string;
  control: StyleFieldControl;
  options?: Array<{ value: string; label: string }>;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
};

// `hover` steht bewusst nicht in STYLE_FIELDS — ein verschachteltes
// Objekt passt in keinen der vier Controls. Der Editor rendert es als eigenen
// kleinen Block; alle flachen Felder ziehen aus dieser Liste automatisch nach.
export const STYLE_FIELDS: StyleField[] = [
  // Farben
  { key: "text", group: "colors", label: "Textfarbe", control: "color" },
  { key: "heading", group: "colors", label: "Überschriften", control: "color" },
  { key: "muted", group: "colors", label: "Gedämpfter Text", control: "color" },
  { key: "accent", group: "colors", label: "Akzent", control: "color" },
  { key: "bg", group: "colors", label: "Hintergrund", control: "color" },
  { key: "border", group: "colors", label: "Rahmenfarbe", control: "color" },

  // Typografie
  {
    key: "fontFamily",
    group: "typography",
    label: "Schriftart",
    control: "select",
    options: [
      { value: "body", label: "Fließtext" },
      { value: "heading", label: "Überschrift" },
      { value: "serif", label: "Serif" },
      { value: "mono", label: "Monospace" },
    ],
  },
  { key: "fontScale", group: "typography", label: "Schriftgröße", control: "slider", min: 0.75, max: 2, step: 0.05, unit: "×" },
  { key: "weightShift", group: "typography", label: "Schriftstärke", control: "slider", min: -2, max: 2, step: 1 },
  { key: "lineHeight", group: "typography", label: "Zeilenhöhe", control: "slider", min: 0.8, max: 1.6, step: 0.05, unit: "×" },
  { key: "letterSpacing", group: "typography", label: "Laufweite", control: "slider", min: -0.05, max: 0.3, step: 0.005, unit: "em" },
  { key: "italic", group: "typography", label: "Kursiv", control: "toggle" },
  { key: "underline", group: "typography", label: "Unterstrichen", control: "toggle" },
  { key: "uppercase", group: "typography", label: "Großbuchstaben", control: "toggle" },

  // Ausrichtung & Abstände
  {
    key: "align",
    group: "spacing",
    label: "Ausrichtung",
    control: "select",
    options: [
      { value: "left", label: "Links" },
      { value: "center", label: "Zentriert" },
      { value: "right", label: "Rechts" },
    ],
  },
  { key: "paddingX", group: "spacing", label: "Innenabstand horizontal", control: "number", min: 0, max: 400, step: 1, unit: "px" },
  { key: "paddingY", group: "spacing", label: "Innenabstand vertikal", control: "number", min: 0, max: 400, step: 1, unit: "px" },
  { key: "marginY", group: "spacing", label: "Außenabstand vertikal", control: "number", min: -400, max: 400, step: 1, unit: "px" },
  { key: "paddingXMobile", group: "spacing", label: "Innenabstand horizontal (mobil)", control: "number", min: 0, max: 400, step: 1, unit: "px" },
  { key: "paddingYMobile", group: "spacing", label: "Innenabstand vertikal (mobil)", control: "number", min: 0, max: 400, step: 1, unit: "px" },
  { key: "marginYMobile", group: "spacing", label: "Außenabstand vertikal (mobil)", control: "number", min: -400, max: 400, step: 1, unit: "px" },

  // Effekte
  { key: "radius", group: "effects", label: "Eckenradius", control: "number", min: 0, max: 200, step: 1, unit: "px" },
  { key: "borderWidth", group: "effects", label: "Rahmenstärke", control: "number", min: 0, max: 32, step: 1, unit: "px" },
  {
    key: "shadow",
    group: "effects",
    label: "Schatten",
    control: "select",
    options: [
      { value: "none", label: "Kein" },
      { value: "sm", label: "Klein" },
      { value: "md", label: "Mittel" },
      { value: "lg", label: "Groß" },
      { value: "xl", label: "Sehr groß" },
      { value: "2xl", label: "Maximal" },
      { value: "inner", label: "Innen" },
    ],
  },
  { key: "opacity", group: "effects", label: "Deckkraft", control: "slider", min: 0, max: 1, step: 0.05 },
];

// ---------------------------------------------------------------------------
// 4. Tailwind-v4-Defaults + Maps
// ---------------------------------------------------------------------------

/** Identisch zur SHADOWS-Map in lib/page-builder/runtime-css.ts — hier liegt jetzt die Quelle. */
export const SHADOWS: Record<Exclude<StyleShadow, "none">, string> = {
  sm: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
  md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
  lg: "0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)",
  xl: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
  "2xl": "0 25px 50px -12px rgb(0 0 0 / 0.25)",
  inner: "inset 0 2px 4px 0 rgb(0 0 0 / 0.05)",
};

/** Tailwind-v4-Defaults in rem. */
const TEXT_SIZES: Array<[string, number]> = [
  ["xs", 0.75], ["sm", 0.875], ["base", 1], ["lg", 1.125], ["xl", 1.25],
  ["2xl", 1.5], ["3xl", 1.875], ["4xl", 2.25], ["5xl", 3], ["6xl", 3.75],
  ["7xl", 4.5], ["8xl", 6], ["9xl", 8],
];

const FONT_WEIGHTS: Array<[string, number]> = [
  ["thin", 100], ["extralight", 200], ["light", 300], ["normal", 400],
  ["medium", 500], ["semibold", 600], ["bold", 700], ["extrabold", 800],
  ["black", 900],
];

const LEADINGS: Array<[string, number]> = [
  ["tight", 1.25], ["snug", 1.375], ["normal", 1.5], ["relaxed", 1.625], ["loose", 2],
];

/** Defaults in em. */
const TRACKINGS: Array<[string, number]> = [
  ["tighter", -0.05], ["tight", -0.025], ["normal", 0],
  ["wide", 0.025], ["wider", 0.05], ["widest", 0.1],
];

/**
 * `--font-body` wird NICHT überschrieben. Gesetzt wird `font-family`
 * auf dem Container (vererbt sich) und zusätzlich `--font-heading`, weil die
 * h1..h6-Regel in globals.css daraus liest. Stacks, die die Zielvariable selbst
 * referenzieren, filtert `pushVar()` raus — sonst zyklisch.
 */
const FONT_STACKS: Record<StyleFontFamily, string> = {
  body: "var(--font-body), ui-sans-serif, system-ui, sans-serif",
  heading: "var(--font-heading), var(--font-body), ui-sans-serif, system-ui, sans-serif",
  serif: 'var(--font-source-serif), Georgia, "Times New Roman", serif',
  mono: "var(--font-plex-mono), ui-monospace, SFMono-Regular, monospace",
};

function resolveColor(value: string): string {
  return value.startsWith("token:") ? `var(--${value.slice(6)})` : value;
}

/**
 * Custom Property nur setzen, wenn ihr Wert sie nicht selbst referenziert.
 * `token:primary` auf `accent` ergäbe `--primary:var(--primary)`, der
 * Überschriften-Stack ergäbe `--font-heading:var(--font-heading), …` — beides
 * zyklisch, also „invalid at computed-value time". Das killt nicht nur die
 * Variable, sondern auch die daneben stehende `color:`/`font-family:`-Zeile.
 */
function pushVar(out: string[], name: string, value: string): void {
  if (!value.includes(`var(--${name})`)) out.push(`--${name}:${value}`);
}

/**
 * Lesbare Schriftfarbe auf `color`, oder `null`, wenn sich der Wert nicht
 * berechnen lässt (`var(--…)`, benannte Farbe, hsl()). Helligkeit nach
 * ITU-R BT.601 — grob, aber genau die Entscheidung, die hier ansteht:
 * dunkle Schrift auf heller Fläche, helle auf dunkler.
 */
function readableOn(color: string): string | null {
  const hex = /^#([0-9a-f]{3,8})$/i.exec(color.trim());
  let rgb: number[] | null = null;

  if (hex) {
    const h = hex[1];
    if (h.length === 3 || h.length === 4) {
      rgb = [0, 1, 2].map((i) => parseInt(h[i] + h[i], 16));
    } else if (h.length === 6 || h.length === 8) {
      rgb = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    }
  } else {
    const fn = /^rgba?\(([^)]*)\)$/i.exec(color.trim());
    if (fn) {
      const parts = fn[1].split(/[\s,/]+/).filter(Boolean).slice(0, 3);
      if (parts.length === 3) {
        const values = parts.map((p) =>
          p.endsWith("%") ? (Number.parseFloat(p) * 255) / 100 : Number.parseFloat(p),
        );
        if (values.every((v) => Number.isFinite(v))) rgb = values;
      }
    }
  }

  if (!rgb) return null;
  const luma = (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  return luma > 0.6 ? "#111111" : "#ffffff";
}

// ---------------------------------------------------------------------------
// 5. CSS-Erzeugung
// ---------------------------------------------------------------------------

/**
 * CSS-Deklarationen ohne Selektor und ohne geschweifte Klammern,
 * z. B. `--foreground:#111;font-style:italic`.
 *
 * Mobile-Felder gehören nicht hierher, dafür `styleToMobileDeclarations()`.
 * Was sich nicht über Variablen abbilden lässt (heading, hover), liefert
 * `styleToNestedRules()`.
 */
export function styleToDeclarations(style: StyleProps): string {
  const out: string[] = [];

  // Farben
  if (style.text) {
    const c = resolveColor(style.text);
    pushVar(out, "foreground", c);
    out.push(`color:${c}`);
  }
  if (style.muted) pushVar(out, "muted-foreground", resolveColor(style.muted));
  if (style.accent) {
    const c = resolveColor(style.accent);
    pushVar(out, "primary", c);
    pushVar(out, "accent", c);
    // Ohne die beiden *-foreground bleibt die Schriftfarbe aus globals.css
    // stehen: jeder `bg-primary text-primary-foreground`-Button wäre bei hellem
    // Akzent weiß auf hell. Bei `token:`-Werten lässt sich nichts rechnen —
    // dann bleibt es beim Default.
    const fg = readableOn(c);
    if (fg) {
      pushVar(out, "primary-foreground", fg);
      pushVar(out, "accent-foreground", fg);
    }
  }
  if (style.border) pushVar(out, "border", resolveColor(style.border));
  if (style.bg) {
    const c = resolveColor(style.bg);
    pushVar(out, "background", c);
    out.push(`background-color:${c}`);
  }

  // Schriftart
  if (style.fontFamily) {
    const stack = FONT_STACKS[style.fontFamily];
    if (stack) {
      pushVar(out, "font-heading", stack);
      out.push(`font-family:${stack}`);
    }
  }

  // Schriftgröße: alle --text-* Stufen neu setzen
  if (typeof style.fontScale === "number") {
    for (const [name, rem] of TEXT_SIZES) {
      out.push(`--text-${name}:calc(${rem}rem * ${style.fontScale})`);
    }
  }

  // Schriftstärke: jede Stufe um n*100 verschieben, geklemmt 100..900
  if (typeof style.weightShift === "number" && style.weightShift !== 0) {
    const shift = Math.round(style.weightShift) * 100;
    for (const [name, weight] of FONT_WEIGHTS) {
      out.push(`--font-weight-${name}:${Math.min(900, Math.max(100, weight + shift))}`);
    }
  }

  // Zeilenhöhe
  if (typeof style.lineHeight === "number") {
    for (const [name, value] of LEADINGS) {
      out.push(`--leading-${name}:calc(${value} * ${style.lineHeight})`);
    }
    out.push(`line-height:${style.lineHeight}`);
  }

  // Laufweite
  if (typeof style.letterSpacing === "number") {
    const n = style.letterSpacing;
    const offset = n < 0 ? `- ${Math.abs(n)}em` : `+ ${n}em`;
    for (const [name, value] of TRACKINGS) {
      out.push(`--tracking-${name}:calc(${value}em ${offset})`);
    }
    out.push(`letter-spacing:${n}em`);
  }

  if (style.italic) out.push("font-style:italic");
  if (style.underline) out.push("text-decoration-line:underline");
  if (style.uppercase) out.push("text-transform:uppercase");
  if (style.align) out.push(`text-align:${style.align}`);

  if (typeof style.paddingX === "number") {
    out.push(`padding-left:${style.paddingX}px`, `padding-right:${style.paddingX}px`);
  }
  if (typeof style.paddingY === "number") {
    out.push(`padding-top:${style.paddingY}px`, `padding-bottom:${style.paddingY}px`);
  }
  if (typeof style.marginY === "number") {
    out.push(`margin-top:${style.marginY}px`, `margin-bottom:${style.marginY}px`);
  }

  if (typeof style.radius === "number") out.push(`border-radius:${style.radius}px`);
  if (typeof style.borderWidth === "number") {
    out.push(`border-width:${style.borderWidth}px`, "border-style:solid");
  }
  if (typeof style.opacity === "number") out.push(`opacity:${style.opacity}`);
  if (style.shadow) {
    out.push(`box-shadow:${style.shadow === "none" ? "none" : SHADOWS[style.shadow]}`);
  }

  return out.join(";");
}

/** Nur die *Mobile-Felder, gleiche Konvention wie `styleToDeclarations()`. */
export function styleToMobileDeclarations(style: StyleProps): string {
  const out: string[] = [];
  if (typeof style.paddingXMobile === "number") {
    out.push(`padding-left:${style.paddingXMobile}px`, `padding-right:${style.paddingXMobile}px`);
  }
  if (typeof style.paddingYMobile === "number") {
    out.push(`padding-top:${style.paddingYMobile}px`, `padding-bottom:${style.paddingYMobile}px`);
  }
  if (typeof style.marginYMobile === "number") {
    out.push(`margin-top:${style.marginYMobile}px`, `margin-bottom:${style.marginYMobile}px`);
  }
  return out.join(";");
}

/**
 * Komplette Regeln für das, was nicht über eine Variable geht:
 * Überschriften-Farbe (es gibt keine `--heading`-Variable) und :hover.
 * Leerer String, wenn nichts anfällt.
 */
export function styleToNestedRules(style: StyleProps, selector: string): string {
  const rules: string[] = [];

  if (style.heading) {
    rules.push(`${selector} :is(h1,h2,h3,h4,h5,h6){color:${resolveColor(style.heading)}}`);
  }

  const hover = style.hover;
  if (hover) {
    const decls: string[] = [];
    if (hover.bg) decls.push(`background-color:${resolveColor(hover.bg)}`);
    if (hover.text) decls.push(`color:${resolveColor(hover.text)}`);
    if (typeof hover.opacity === "number") decls.push(`opacity:${hover.opacity}`);
    if (typeof hover.scale === "number") decls.push(`transform:scale(${hover.scale})`);
    if (decls.length > 0) rules.push(`${selector}:hover{${decls.join(";")}}`);
  }

  return rules.join("\n");
}

/**
 * Gleiches Mapping wie `styleToDeclarations()`, aber als React-Style-Objekt für
 * die Editor-Vorschau (der Canvas rendert React direkt, nicht über Runtime-CSS).
 *
 * Parst den Deklarations-String zurück, statt das Mapping ein zweites
 * Mal auszuschreiben — genau ein Ort, an dem ein neues Feld gepflegt wird.
 * Werte enthalten nie ein `;`, dafür sorgt `sanitizeStyleProps()`.
 */
export function styleToCssVars(style: StyleProps): CSSProperties {
  const out: Record<string, string> = {};
  for (const decl of styleToDeclarations(style).split(";")) {
    const idx = decl.indexOf(":");
    if (idx < 0) continue;
    const prop = decl.slice(0, idx);
    const value = decl.slice(idx + 1);
    // Custom Properties bleiben wie sie sind, echte CSS-Properties brauchen camelCase.
    out[prop.startsWith("--") ? prop : prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())] =
      value;
  }
  // CSS-Custom-Properties kennt React.CSSProperties nicht — Cast ist unvermeidbar.
  return out as CSSProperties;
}

// ---------------------------------------------------------------------------
// 6. Validierung an der Schreibgrenze
// ---------------------------------------------------------------------------

const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
// Bewusst eng: keine `;`, `}`, `<`, keine verschachtelten Funktionen (kein url()).
const COLOR_FN = /^(?:rgb|rgba|hsl|hsla)\(\s*[0-9a-z.%,/\s-]{1,60}\)$/i;
// Benannte CSS-Farben („red", „tomato") und Schlüsselwörter („transparent",
// „inherit"). Reine Buchstaben können einen Deklarationsblock nicht verlassen;
// ist der Name erfunden, ignoriert der Browser genau diese eine Deklaration.
const KEYWORD = /^[a-z]{3,24}$/i;
// Getippte Variablen-Referenz. Der Editor bietet dafür die Token-Knöpfe, aber
// wer `var(--primary)` von Hand eintippt, hat es bisher still verloren.
const VAR_REF = /^var\(\s*--[a-z0-9-]{1,40}\s*\)$/i;
const TOKEN_KEYS = new Set<string>(THEME_COLOR_TOKENS.map((t) => t.key));

/**
 * Der Wert landet ungeprüft in einem `<style>`-Block — das hier ist eine
 * CSS-Injection-Grenze. Konservative Whitelist: kein `}`, kein `;`, kein `<`
 * darf durchkommen. Alles, was nicht passt, wird verworfen.
 */
function color(input: unknown): string | undefined {
  if (typeof input !== "string") return undefined;
  const value = input.trim();
  if (!value || value.length > 64) return undefined;
  if (HEX.test(value) || COLOR_FN.test(value)) return value;
  if (KEYWORD.test(value) || VAR_REF.test(value)) return value;
  if (value.startsWith("token:") && TOKEN_KEYS.has(value.slice(6))) return value;
  return undefined;
}

/**
 * Für den Editor: überlebt dieser Farbwert das Speichern? Ohne diese Prüfung im
 * UI markiert der Design-Tab eine Eingabe wie „rot" als gesetzt, `color()` wirft
 * sie beim Speichern weg und nach dem Reload ist sie kommentarlos verschwunden.
 */
export function isSupportedColorValue(input: string): boolean {
  return color(input) !== undefined;
}

function num(input: unknown, min: number, max: number, round = false): number | undefined {
  if (typeof input !== "number" || !Number.isFinite(input)) return undefined;
  const clamped = Math.min(max, Math.max(min, input));
  return round ? Math.round(clamped) : clamped;
}

function bool(input: unknown): boolean | undefined {
  return typeof input === "boolean" ? input : undefined;
}

function oneOf<T extends string>(input: unknown, allowed: readonly T[]): T | undefined {
  return typeof input === "string" && (allowed as readonly string[]).includes(input)
    ? (input as T)
    : undefined;
}

/** Setzt den Key nur, wenn ein Wert übrig blieb — so bleibt `StyleProps` sparsam. */
function put<K extends keyof StyleProps>(target: StyleProps, key: K, value: StyleProps[K]) {
  if (value !== undefined) target[key] = value;
}

export function sanitizeStyleProps(input: unknown): StyleProps {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const raw = input as Record<string, unknown>;
  const out: StyleProps = {};

  put(out, "text", color(raw.text));
  put(out, "muted", color(raw.muted));
  put(out, "heading", color(raw.heading));
  put(out, "accent", color(raw.accent));
  put(out, "bg", color(raw.bg));
  put(out, "border", color(raw.border));

  put(out, "fontFamily", oneOf(raw.fontFamily, ["body", "heading", "serif", "mono"] as const));
  put(out, "fontScale", num(raw.fontScale, 0.75, 2));
  put(out, "weightShift", num(raw.weightShift, -2, 2, true));
  put(out, "italic", bool(raw.italic));
  put(out, "underline", bool(raw.underline));
  put(out, "uppercase", bool(raw.uppercase));
  put(out, "lineHeight", num(raw.lineHeight, 0.8, 1.6));
  put(out, "letterSpacing", num(raw.letterSpacing, -0.05, 0.3));

  put(out, "align", oneOf(raw.align, ["left", "center", "right"] as const));
  put(out, "paddingX", num(raw.paddingX, 0, 400, true));
  put(out, "paddingY", num(raw.paddingY, 0, 400, true));
  put(out, "marginY", num(raw.marginY, -400, 400, true));
  put(out, "paddingXMobile", num(raw.paddingXMobile, 0, 400, true));
  put(out, "paddingYMobile", num(raw.paddingYMobile, 0, 400, true));
  put(out, "marginYMobile", num(raw.marginYMobile, -400, 400, true));

  put(out, "radius", num(raw.radius, 0, 200, true));
  put(out, "shadow", oneOf(raw.shadow, ["none", "sm", "md", "lg", "xl", "2xl", "inner"] as const));
  put(out, "opacity", num(raw.opacity, 0, 1));
  put(out, "borderWidth", num(raw.borderWidth, 0, 32, true));

  if (raw.hover && typeof raw.hover === "object" && !Array.isArray(raw.hover)) {
    const h = raw.hover as Record<string, unknown>;
    const hover: StyleHover = {};
    if (color(h.bg) !== undefined) hover.bg = color(h.bg);
    if (color(h.text) !== undefined) hover.text = color(h.text);
    const o = num(h.opacity, 0, 1);
    if (o !== undefined) hover.opacity = o;
    const s = num(h.scale, 0.5, 2);
    if (s !== undefined) hover.scale = s;
    if (Object.keys(hover).length > 0) out.hover = hover;
  }

  return out;
}

// ---------------------------------------------------------------------------
// 7. Vererbung (nur für die Editor-Anzeige)
// ---------------------------------------------------------------------------

/**
 * Flacher Merge von außen nach innen — später im Array gewinnt, `undefined`
 * überschreibt nicht. Wird nur gebraucht, um im Editor „geerbt von Seite" als
 * Platzhalter anzuzeigen; das gerenderte CSS erbt über die Kaskade von allein.
 */
export function resolveInherited(chain: StyleProps[]): StyleProps {
  const out: StyleProps = {};
  for (const style of chain) {
    if (!style) continue;
    for (const [key, value] of Object.entries(style)) {
      if (value !== undefined) (out as Record<string, unknown>)[key] = value;
    }
  }
  return out;
}
