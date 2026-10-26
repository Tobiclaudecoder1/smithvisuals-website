"use server";

import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { loadPropsEditorData, savePageDefaults } from "@/lib/admin/page-editor-data";
import { normalizeJsonObject, mergeJsonObjects } from "@/lib/page-builder/props-helpers";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pages } from "@/lib/db/schema/pages";
import { DEFAULT_LOCALE, normalizeLocale, type Locale } from "@/lib/i18n/config";
import type { BuilderPropsSchema } from "@/lib/page-builder/types";

// ---------------------------------------------------------------------------
// Server Actions für den Frontend-Edit-Mode (WordPress-artige Admin-Bar).
// Werden aus Client-Komponenten auf ÖFFENTLICHEN Seiten aufgerufen →
// jede Action erzwingt selbst die Admin-Rolle.
// Mehrsprachig: lang !== "de" liest/schreibt die default_props_i18n[lang]-
// Slots — gleiche Merge-Semantik wie das Frontend (Variante über DE-Basis).
// ---------------------------------------------------------------------------

async function readLocaleSlot(slug: string, lang: Locale): Promise<Record<string, unknown>> {
  const [row] = await db
    .select({ map: pages.defaultPropsI18n })
    .from(pages)
    .where(eq(pages.slug, slug))
    .limit(1);
  const map = row?.map;
  const slot =
    map && typeof map === "object" && !Array.isArray(map)
      ? (map as Record<string, unknown>)[lang]
      : undefined;
  return normalizeJsonObject(slot);
}

export async function loadInlineEditData(
  slug: string,
  langArg?: string,
): Promise<{
  props: Record<string, unknown>;
  schema: BuilderPropsSchema;
} | null> {
  if (!(await requireAdminApiAuth())) return null;
  const lang = normalizeLocale(langArg);

  // Basis (DE) laden — Schema + Builder-Gruppen-Auflösung.
  const { pageItems } = await loadPropsEditorData(DEFAULT_LOCALE, { pageSlug: slug });
  const item = pageItems[0];
  if (!item) return null;

  let props = item.defaultProps;
  if (lang !== DEFAULT_LOCALE) {
    // Wie das Frontend: Locale-Variante ÜBER die deutsche Basis mergen, damit
    // der Text-Match exakt das trifft, was die Seite gerade anzeigt.
    const variant = await readLocaleSlot(slug, lang);
    if (Object.keys(variant).length > 0) {
      props = mergeJsonObjects(props, variant) as Record<string, unknown>;
    }
  }

  return {
    props,
    schema: item.schema,
  };
}

/**
 * Speichert die Props EINER Sektion. DE → Merge in pages.default_props;
 * andere Sprachen → Merge in den default_props_i18n[lang]-Slot (deutsche
 * Basis bleibt unangetastet).
 */
export async function saveInlineGroup(
  slug: string,
  groupKey: string,
  groupValue: unknown,
  langArg?: string,
): Promise<{ error: string | null }> {
  if (!(await requireAdminApiAuth())) return { error: "Nicht autorisiert." };
  const lang = normalizeLocale(langArg);

  let current: Record<string, unknown>;
  if (lang === DEFAULT_LOCALE) {
    let row: { defaultProps: unknown } | undefined;
    try {
      [row] = await db
        .select({ defaultProps: pages.defaultProps })
        .from(pages)
        .where(eq(pages.slug, slug))
        .limit(1);
    } catch (err) {
      console.error(`[inline-edit] read pages.default_props(${slug}) failed:`, err);
      return { error: err instanceof Error ? err.message : "Unknown database error" };
    }
    if (!row) return { error: `Seite "${slug}" nicht gefunden.` };
    current = normalizeJsonObject(row.defaultProps);
  } else {
    current = await readLocaleSlot(slug, lang);
  }

  const merged = { ...current, [groupKey]: groupValue };

  // compKeyMap mitgeben: eingefügte Builder-Sektionen speichern ihre Gruppen
  // in die components-Row (bzw. deren Locale-Slot), nicht in pages.
  const { builderPageComponentKeyMap } = await loadPropsEditorData(DEFAULT_LOCALE, {
    pageSlug: slug,
  });
  return savePageDefaults(slug, merged, lang, builderPageComponentKeyMap[slug]);
}
