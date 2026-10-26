// Kurzschreibweisen für die Seiten-Schemas dieses Projekts. Reine Fabriken —
// sie erzeugen exakt die Einträge, die sonst von Hand dastünden.
import type { BuilderPropsSchema, PropSchemaEntry } from "@/lib/page-builder/types";

type Extra = { description?: string; advanced?: boolean };

export const text = (order: number, label: string, extra: Extra = {}): PropSchemaEntry => ({
  type: "text",
  order,
  label,
  ...extra,
});

export const longtext = (order: number, label: string, extra: Extra = {}): PropSchemaEntry => ({
  type: "longtext",
  order,
  label,
  ...extra,
});

export const image = (order: number, label: string, extra: Extra = {}): PropSchemaEntry => ({
  type: "image",
  order,
  label,
  ...extra,
});

export const video = (order: number, label: string, extra: Extra = {}): PropSchemaEntry => ({
  type: "video",
  order,
  label,
  ...extra,
});

export const bool = (order: number, label: string, extra: Extra = {}): PropSchemaEntry => ({
  type: "boolean",
  order,
  label,
  ...extra,
});

export const textList = (order: number, label: string, extra: Extra = {}): PropSchemaEntry => ({
  type: "text_list",
  order,
  label,
  ...extra,
});

export const imageList = (order: number, label: string, extra: Extra = {}): PropSchemaEntry => ({
  type: "image_list",
  order,
  label,
  ...extra,
});

export const select = (
  order: number,
  label: string,
  options: Array<{ value: string; label: string }>,
  extra: Extra = {},
): PropSchemaEntry => ({ type: "select", order, label, options, ...extra });

export const group = (
  order: number,
  label: string,
  schema: BuilderPropsSchema,
  extra: Extra = {},
): PropSchemaEntry => ({ type: "group", order, label, schema, ...extra });

export const repeater = (
  order: number,
  label: string,
  itemTitleKey: string,
  itemSchema: BuilderPropsSchema,
  extra: Extra = {},
): PropSchemaEntry => ({ type: "repeater", order, label, itemTitleKey, itemSchema, ...extra });

/** Abschlussblock mit Button — auf jeder Seite gleich aufgebaut. */
export const ctaGroup = (order: number, withEyebrow = false): PropSchemaEntry =>
  group(order, "Aufruf am Seitenende", {
    ...(withEyebrow ? { eyebrow: text(5, "Über-Zeile") } : {}),
    title: text(10, "Überschrift"),
    lead: longtext(20, "Text"),
    label: text(30, "Beschriftung Button"),
    href: text(40, "Ziel Button", { description: "Seitenpfad, z. B. /kontakt.", advanced: true }),
  });
