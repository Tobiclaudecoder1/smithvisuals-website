import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pages as pagesTable, pageSections } from "@/lib/db/schema/pages";
import { components as componentsTable, componentsSection } from "@/lib/db/schema/components";
import { revalidateBuilderRoutes } from "@/lib/page-builder/cache";
import {
  PAGE_TYPE_BUILDER,
  PAGE_TYPE_LANDING,
  PAGE_TYPE_SERVICE,
  PUBLIC_PAGE_TYPES,
} from "@/lib/page-builder/page-types";
import { normalizeJsonObject } from "@/lib/page-builder/props-helpers";
import {
  normalizePropsSchema,
  inferPropsSchemaFromProps,
  patchSchemaFromValues,
} from "@/lib/page-builder/props-schema";
import { getBuilderRegistryEntries } from "@/components/pagebuilder/shared/component-registry";
import { updatePageProps } from "@/lib/pages/revisions";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { resolveComponentSchema, resolvePageSchema } from "@/lib/site/schemas";
import {
  getSectionVisibility,
  orderedSectionKeys,
} from "@/components/site/ordered-sections";
import type { WidgetOrderRow } from "@/components/admin/pagebuilder/landing-widget-order-panel";

/** Seiten-Props, die nicht im Formular editiert werden (eigenes Panel). */
const SECTION_SETTING_KEYS = ["widgetOrder", "sectionVisibility"] as const;

// ---------------------------------------------------------------------------
// Shared data assembly + save logic for the props editor.
// Consumed by /admin/pagebuilder/props (all pages/components) and
// /admin/seiten/[slug] (single page). Single source of truth — the logic
// previously lived inline in the Prop-Manager page.
// ---------------------------------------------------------------------------

type SchemaMap = ReturnType<typeof normalizePropsSchema>;

export type PropsEditorItem = {
  id: string | number;
  key: string;
  label: string;
  defaultProps: Record<string, unknown>;
  schema: SchemaMap;
  updatedAt: string | null;
  meta?: string;
  previewUrl?: string;
  groupPreviewUrls?: Record<string, string>;
  /** Sektions-Reihenfolge/Sichtbarkeit für das „Abschnitte"-Panel (nur Code-Seiten). */
  sections?: WidgetOrderRow[];
  /** In die Seite eingefügte Page-Builder-Sektionen (für Verwaltung im Abschnitte-Tab). */
  builderSections?: Array<{ sectionId: number; componentKey: string; key: string }>;
};

export type DbPageRow = {
  id: number;
  slug: string;
  title: string | null;
  page_type: string;
  default_props: unknown;
  default_props_i18n: Record<string, unknown> | null;
  default_props_schema: unknown;
  updated_at: string | null;
  status: string;
  /** Geplante Veröffentlichung, ISO-String oder null. */
  publish_at: string | null;
};

type DbComponentRow = {
  id: number;
  key: string;
  name: string | null;
  default_props: unknown;
  default_props_i18n: Record<string, unknown> | null;
  props_schema: unknown;
  updated_at: string | null;
};

export function pageTypeLabel(pageType: string) {
  if (pageType === PAGE_TYPE_SERVICE) return "service";
  if (pageType === PAGE_TYPE_LANDING) return "landing";
  if (pageType === PAGE_TYPE_BUILDER) return "builder";
  return pageType;
}

export function pageRoute(pageType: string, slug: string) {
  if (pageType === PAGE_TYPE_SERVICE) return `/services/${slug}`;
  if (slug === "home") return "/";
  return `/${slug}`;
}

/** Read the locale-specific variant from a default_props_i18n map. */
function localeVariant(map: Record<string, unknown> | null, locale: Locale): unknown {
  return map && typeof map === "object" ? map[locale] : undefined;
}

const dbError = (err: unknown) =>
  err instanceof Error ? err.message : "Unknown database error";

function spliceLocale(
  existingMap: unknown,
  locale: Locale,
  props: Record<string, unknown>,
): Record<string, unknown> {
  const cur =
    existingMap && typeof existingMap === "object" && !Array.isArray(existingMap)
      ? { ...(existingMap as Record<string, unknown>) }
      : {};
  cur[locale] = props;
  return cur;
}

/**
 * Read-modify-write a single locale slot inside a component's
 * default_props_i18n map. No partial JSONB merge, so we fetch the map, splice
 * in the locale, and write the whole object back. Pages go through
 * updatePageProps() instead — their writes carry a revision.
 */
async function writeComponentLocaleSlot(
  key: string,
  locale: Locale,
  props: Record<string, unknown>,
): Promise<{ error: string | null }> {
  try {
    const [row] = await db
      .select({ map: componentsTable.defaultPropsI18n })
      .from(componentsTable)
      .where(eq(componentsTable.key, key))
      .limit(1);
    await db
      .update(componentsTable)
      .set({ defaultPropsI18n: spliceLocale(row?.map, locale, props) })
      .where(eq(componentsTable.key, key));
    return { error: null };
  } catch (err) {
    console.error(`[page-editor-data] writeComponentLocaleSlot(${key}) failed:`, err);
    return { error: dbError(err) };
  }
}

export type PropsEditorData = {
  componentItems: PropsEditorItem[];
  pageItems: PropsEditorItem[];
  pages: DbPageRow[];
  componentCount: number;
  /** page slug → { camelCaseKey → component key } for builder pages */
  builderPageComponentKeyMap: Record<string, Record<string, string>>;
};

/**
 * Load all editor items (components + pages) for the given content locale.
 * Pass opts.pageSlug to restrict pageItems to a single page (component data
 * is still loaded fully — needed to resolve schemas/defaults).
 */
export async function loadPropsEditorData(
  lang: Locale,
  opts: { pageSlug?: string } = {},
): Promise<PropsEditorData> {
  const [componentRows, pageRows] = await Promise.all([
    db
      .select({
        id: componentsTable.id,
        key: componentsTable.key,
        name: componentsTable.name,
        default_props: componentsTable.defaultProps,
        default_props_i18n: componentsTable.defaultPropsI18n,
        props_schema: componentsTable.propsSchema,
        updated_at: componentsTable.updatedAt,
      })
      .from(componentsTable)
      .orderBy(asc(componentsTable.key)),
    db
      .select({
        id: pagesTable.id,
        slug: pagesTable.slug,
        title: pagesTable.title,
        page_type: pagesTable.pageType,
        default_props: pagesTable.defaultProps,
        default_props_i18n: pagesTable.defaultPropsI18n,
        default_props_schema: pagesTable.defaultPropsSchema,
        updated_at: pagesTable.updatedAt,
        status: pagesTable.status,
        publish_at: pagesTable.publishAt,
      })
      .from(pagesTable)
      .where(
        opts.pageSlug
          ? and(
              inArray(pagesTable.pageType, PUBLIC_PAGE_TYPES),
              eq(pagesTable.slug, opts.pageSlug),
            )
          : inArray(pagesTable.pageType, PUBLIC_PAGE_TYPES),
      )
      .orderBy(asc(pagesTable.slug)),
  ]);

  const components: DbComponentRow[] = componentRows
    .filter((c): c is typeof c & { key: string } => Boolean(c.key))
    .map((c) => ({
      ...c,
      default_props_i18n: c.default_props_i18n as Record<string, unknown> | null,
      updated_at: c.updated_at.toISOString(),
    }));
  const pages: DbPageRow[] = pageRows.map((p) => ({
    ...p,
    default_props_i18n: p.default_props_i18n as Record<string, unknown> | null,
    updated_at: p.updated_at.toISOString(),
    publish_at: p.publish_at?.toISOString() ?? null,
  }));

  // When editing a non-German locale, build all editor items from that locale's
  // variant in default_props_i18n (falling back to the German base so the field
  // structure stays visible for any not-yet-translated entries). The schema is
  // language-agnostic and stays as-is.
  if (lang !== DEFAULT_LOCALE) {
    const hasContent = (v: unknown) =>
      Boolean(v) && typeof v === "object" && Object.keys(v as object).length > 0;
    for (const c of components) {
      const variant = localeVariant(c.default_props_i18n, lang);
      if (hasContent(variant)) c.default_props = variant;
    }
    for (const p of pages) {
      const variant = localeVariant(p.default_props_i18n, lang);
      if (hasContent(variant)) p.default_props = variant;
    }
  }

  // Build component editor items from the registry (source of truth for all components).
  // DB rows override registry defaults where available.
  type ComponentEntry = {
    key: string;
    schema: SchemaMap;
    defaultProps: Record<string, unknown>;
  };
  const componentByKey = new Map<string, ComponentEntry>();
  const dbByKey = new Map(components.map((c) => [c.key, c]));

  const registryEntries = getBuilderRegistryEntries().sort((a, b) =>
    a.key.localeCompare(b.key),
  );

  const componentItems: PropsEditorItem[] = registryEntries.map((entry) => {
    const dbRow = dbByKey.get(entry.key);

    const defaultProps =
      dbRow && Object.keys(normalizeJsonObject(dbRow.default_props)).length > 0
        ? normalizeJsonObject(dbRow.default_props)
        : (entry.defaultProps as Record<string, unknown>);

    const base = resolveComponentSchema(entry.key, dbRow?.props_schema, defaultProps);
    const schema = patchSchemaFromValues(base, defaultProps);

    componentByKey.set(entry.key, { key: entry.key, schema, defaultProps });
    // Also index without underscores so faq_1 → faq1 lookup works
    componentByKey.set(entry.key.replace(/_/g, ""), { key: entry.key, schema, defaultProps });

    return {
      id: dbRow?.id ?? entry.key,
      key: entry.key,
      label: dbRow?.name ?? entry.name ?? entry.key,
      defaultProps,
      schema,
      updatedAt: dbRow?.updated_at ?? null,
      meta: !dbRow ? "registry only" : undefined,
      previewUrl: `/preview/component/${entry.key}`,
    };
  });

  // Load sections → components for EVERY page in the result set. `pages` is
  // already filtered to PUBLIC_PAGE_TYPES, i.e. exactly the rows the public
  // renderer reads sections for — no extra page_type filter here, or code pages
  // (all landing_page) show live sections to visitors that no admin can see.
  const sectionPageIds = pages.map((p) => p.id);
  type DbSectionComponentRow = { page_id: number; page_section_id: number; component_key: string; instance_props: unknown };
  const builderComponentsByPageId = new Map<number, DbSectionComponentRow[]>();

  if (sectionPageIds.length > 0) {
    // One join instead of the three round-trips the PostgREST version needed.
    const rows = await db
      .select({
        page_id: pageSections.pageId,
        page_section_id: componentsSection.pageSectionId,
        component_key: componentsTable.key,
        instance_props: componentsSection.instanceProps,
      })
      .from(componentsSection)
      .innerJoin(pageSections, eq(pageSections.id, componentsSection.pageSectionId))
      .innerJoin(componentsTable, eq(componentsTable.id, componentsSection.componentId))
      .where(inArray(pageSections.pageId, sectionPageIds));

    for (const row of rows) {
      if (row.page_id === null || row.page_section_id === null || !row.component_key) continue;
      const bucket = builderComponentsByPageId.get(row.page_id);
      const entry: DbSectionComponentRow = {
        page_id: row.page_id,
        page_section_id: row.page_section_id,
        component_key: row.component_key,
        instance_props: row.instance_props,
      };
      if (bucket) bucket.push(entry);
      else builderComponentsByPageId.set(row.page_id, [entry]);
    }
  }

  // Serializable map: page slug → { camelCaseKey → component key }.
  // Used by savePageDefaults to route component group saves to the right table.
  const builderPageComponentKeyMap: Record<string, Record<string, string>> = {};
  for (const page of pages) {
    const comps = builderComponentsByPageId.get(page.id) ?? [];
    // A code page owns props under its own section keys (hero, cta, …). Those
    // stay on the page row — never reroute them into the components table just
    // because a component happens to share the name.
    const ownProps = normalizeJsonObject(page.default_props);
    const keyMap: Record<string, string> = {};
    for (const comp of comps) {
      const camelKey = comp.component_key.replace(/_(\w)/g, (_, c: string) => c.toUpperCase());
      if (camelKey in ownProps) continue;
      keyMap[camelKey] = comp.component_key;
    }
    if (Object.keys(keyMap).length > 0) {
      builderPageComponentKeyMap[page.slug] = keyMap;
    }
  }

  // Build page editor items — include resolved schema.
  const pageItems: PropsEditorItem[] = pages.map((p) => {
    const rawDefaultProps = normalizeJsonObject(p.default_props);

    // Sektions-Panel-Daten (nur Code-Seiten mit Defs) — VOR dem Strippen lesen.
    // In die Seite eingefügte Builder-Sektionen werden als zusätzliche Keys
    // (camelCase des Component-Keys, wie lib/site/builder-extras.tsx) angehängt.
    const sectionDefs = PAGE_SECTION_DEFS[p.slug];
    let sections: WidgetOrderRow[] | undefined;
    let builderSections: PropsEditorItem["builderSections"];
    if (sectionDefs) {
      const labelByKey = new Map(sectionDefs.map((d) => [d.key, d.label]));
      const allKeys = sectionDefs.map((d) => d.key);
      const seenBuilderKeys = new Set<string>();
      builderSections = [];
      for (const comp of builderComponentsByPageId.get(p.id) ?? []) {
        let camelKey = comp.component_key.replace(/_(\w)/g, (_, c: string) => c.toUpperCase());
        if (seenBuilderKeys.has(camelKey)) camelKey = `${camelKey}_${comp.page_section_id}`;
        seenBuilderKeys.add(camelKey);
        builderSections.push({
          sectionId: comp.page_section_id,
          componentKey: comp.component_key,
          key: camelKey,
        });
        if (!allKeys.includes(camelKey)) {
          allKeys.push(camelKey);
          labelByKey.set(camelKey, `Builder: ${comp.component_key}`);
        }
      }
      sections = orderedSectionKeys(rawDefaultProps, allKeys).map((key) => ({
        key,
        label: labelByKey.get(key) ?? key,
        ...getSectionVisibility(rawDefaultProps, key),
      }));
    }

    // Reihenfolge/Sichtbarkeit nicht als Formularfelder anzeigen — eigenes Panel.
    for (const k of SECTION_SETTING_KEYS) {
      delete rawDefaultProps[k];
    }

    // Auto-add component keys from the page's sections/components so their
    // props are editable in the Inhalte-Tab. Applies to every page that can
    // carry sections (builder pages AND code pages) — see PUBLIC_PAGE_TYPES.
    {
      const builderComps = builderComponentsByPageId.get(p.id) ?? [];
      const usedKeys = new Set<string>();
      for (const comp of builderComps) {
        const camelKey = comp.component_key.replace(/_(\w)/g, (_, c: string) => c.toUpperCase());
        if (!usedKeys.has(camelKey) && !(camelKey in rawDefaultProps)) {
          const instanceProps = normalizeJsonObject(comp.instance_props);
          rawDefaultProps[camelKey] = Object.keys(instanceProps).length > 0 ? instanceProps : {};
          usedKeys.add(camelKey);
        }
      }
    }

    // Expand page props using component defaults where available.
    // - empty {} props: substituted with the matched component's defaultProps
    // - non-empty object props: kept as-is (patchSchemaFromValues will build sub-schema)
    const defaultProps: Record<string, unknown> = {};
    const componentOverrideSchema: Record<string, SchemaMap[string]> = {};
    const groupPreviewUrls: Record<string, string> = {};
    const normalized = resolvePageSchema(p.slug, p.default_props_schema);
    for (const k of SECTION_SETTING_KEYS) {
      delete normalized[k];
    }

    // Collect all prop keys from both values AND schema so component
    // overrides work even when no prop value is stored yet.
    const allPropKeys = new Set([
      ...Object.keys(rawDefaultProps),
      ...Object.keys(normalized),
    ]);

    for (const propKey of allPropKeys) {
      const propValue = rawDefaultProps[propKey] ?? {};
      const matchedComponent =
        componentByKey.get(propKey) ??
        componentByKey.get(propKey.replace(/_/g, "")) ??
        componentByKey.get(propKey.toLowerCase().replace(/_/g, ""));

      if (matchedComponent) {
        const isObjectValue =
          propValue !== null &&
          typeof propValue === "object" &&
          !Array.isArray(propValue);
        const isEmptyObject = isObjectValue && Object.keys(propValue as object).length === 0;

        if (!isObjectValue || isEmptyObject) {
          // Nothing stored in page → use component defaults
          defaultProps[propKey] = matchedComponent.defaultProps;
        } else {
          // Page has stored values → use them directly (page takes priority)
          defaultProps[propKey] = propValue;
        }

        // Merge component schema with page schema.
        // Page schema (from migrations) takes priority — curated source of truth.
        const pageGroupEntry = normalized[propKey];
        const pageGroupSchema =
          pageGroupEntry &&
          typeof pageGroupEntry === "object" &&
          "type" in pageGroupEntry &&
          pageGroupEntry.type === "group" &&
          "schema" in pageGroupEntry &&
          pageGroupEntry.schema
            ? (pageGroupEntry.schema as Record<string, SchemaMap[string]>)
            : {};
        const mergedSchema = {
          ...matchedComponent.schema,
          ...pageGroupSchema,
        } as Record<string, SchemaMap[string]>;

        componentOverrideSchema[propKey] = {
          type: "group",
          label: (pageGroupEntry && "label" in pageGroupEntry && typeof pageGroupEntry.label === "string")
            ? pageGroupEntry.label
            : propKey,
          schema: mergedSchema,
        };
        groupPreviewUrls[propKey] = `/preview/component/${matchedComponent.key}`;
      } else {
        defaultProps[propKey] = propValue;
      }
    }

    const base: SchemaMap =
      Object.keys(normalized).length > 0
        ? { ...normalized, ...componentOverrideSchema }
        : { ...inferPropsSchemaFromProps(defaultProps), ...componentOverrideSchema };
    const schema = patchSchemaFromValues(base, defaultProps);

    const route = pageRoute(p.page_type, p.slug);

    return {
      id: p.id,
      key: p.slug,
      label: p.title?.trim() || p.slug,
      defaultProps,
      schema,
      updatedAt: p.updated_at,
      meta: `${pageTypeLabel(p.page_type)} · ${route}`,
      previewUrl: route,
      groupPreviewUrls,
      sections,
      builderSections,
    };
  });

  return {
    componentItems,
    pageItems,
    pages,
    componentCount: components.length,
    builderPageComponentKeyMap,
  };
}

// ---------------------------------------------------------------------------
// Save helpers — called from inline server actions in the admin pages.
// ---------------------------------------------------------------------------

export async function saveComponentDefaults(
  key: string,
  props: Record<string, unknown>,
  lang: Locale,
): Promise<{ error: string | null }> {
  try {
    // Check whether a DB row already exists so we don't overwrite the name
    const [existing] = await db
      .select({ id: componentsTable.id })
      .from(componentsTable)
      .where(eq(componentsTable.key, key))
      .limit(1);

    // Non-German edits go into the default_props_i18n[locale] slot; German
    // edits the base column.
    if (lang !== DEFAULT_LOCALE) {
      if (existing) {
        const { error } = await writeComponentLocaleSlot(key, lang, props);
        if (error) return { error };
      } else {
        await db
          .insert(componentsTable)
          .values({ key, name: key, defaultPropsI18n: { [lang]: props } });
      }
    } else if (existing) {
      await db
        .update(componentsTable)
        .set({ defaultProps: props })
        .where(eq(componentsTable.key, key));
    } else {
      await db.insert(componentsTable).values({ key, name: key, defaultProps: props });
    }

    revalidateBuilderRoutes();
    return { error: null };
  } catch (err) {
    console.error(`[page-editor-data] saveComponentDefaults(${key}) failed:`, err);
    return { error: dbError(err) };
  }
}

/**
 * widgetOrder/sectionVisibility werden im Formular nicht angezeigt (eigenes
 * Panel) — beim Voll-Überschreiben von default_props aus dem bestehenden Stand
 * übernehmen, sonst gingen sie bei jedem Seiten-Save verloren.
 */
function withPreservedSectionSettings(
  cur: Record<string, unknown>,
  props: Record<string, unknown>,
): Record<string, unknown> {
  const merged = { ...props };
  for (const k of SECTION_SETTING_KEYS) {
    if (!(k in merged) && cur[k] !== undefined) {
      merged[k] = cur[k];
    }
  }
  return merged;
}

export async function savePageDefaults(
  slug: string,
  props: Record<string, unknown>,
  lang: Locale,
  /** camelCaseKey → component key for builder pages (from loadPropsEditorData) */
  compKeyMap: Record<string, string> | undefined,
): Promise<{ error: string | null }> {
  try {
    // Wer speichert — landet als `created_by` an der Revision. Der Guard sitzt
    // in der aufrufenden Server Action, hier geht es nur um die Zuordnung:
    // ein fehlgeschlagener Session-Lookup darf den Save nicht verhindern.
    const savedBy = await getCurrentUser()
      .then((u) => u?.id ?? null)
      .catch(() => null);

    // For builder pages: component group keys belong in components, not pages.
    const isComponentGroup = (camelKey: string) => {
      const v = props[camelKey];
      return v !== undefined && v !== null && typeof v === "object" && !Array.isArray(v);
    };

    if (lang !== DEFAULT_LOCALE) {
      // Non-German: write into each target's default_props_i18n[locale] slot.
      let pageProps = props;
      if (compKeyMap && Object.keys(compKeyMap).length > 0) {
        for (const [camelKey, compKey] of Object.entries(compKeyMap)) {
          if (!isComponentGroup(camelKey)) continue;
          const { error } = await writeComponentLocaleSlot(
            compKey, lang, props[camelKey] as Record<string, unknown>,
          );
          if (error) return { error };
        }
        pageProps = Object.fromEntries(
          Object.entries(props).filter(([k]) => !(k in compKeyMap)),
        );
      }
      const { error } = await updatePageProps(slug, savedBy, (cur) => ({
        defaultPropsI18n: spliceLocale(cur.defaultPropsI18n, lang, pageProps),
      }));
      if (error) return { error };

      revalidateBuilderRoutes(slug);
      return { error: null };
    }

    // German: write the base columns directly.
    let pageOnlyProps = props;
    if (compKeyMap && Object.keys(compKeyMap).length > 0) {
      // Save each component group's value to its components row
      await Promise.all(
        Object.entries(compKeyMap)
          .filter(([camelKey]) => isComponentGroup(camelKey))
          .map(([camelKey, compKey]) =>
            db
              .update(componentsTable)
              .set({ defaultProps: props[camelKey] as Record<string, unknown> })
              .where(eq(componentsTable.key, compKey)),
          ),
      );

      // Save only the non-component props to the page row
      pageOnlyProps = Object.fromEntries(
        Object.entries(props).filter(([k]) => !(k in compKeyMap)),
      );
    }

    const { error } = await updatePageProps(slug, savedBy, (cur) => ({
      defaultProps: withPreservedSectionSettings(cur.defaultProps, pageOnlyProps),
    }));
    if (error) return { error };

    revalidateBuilderRoutes(slug);
    return { error: null };
  } catch (err) {
    console.error(`[page-editor-data] savePageDefaults(${slug}) failed:`, err);
    return { error: dbError(err) };
  }
}

/**
 * Sektions-Reihenfolge + Sichtbarkeit einer Seite speichern:
 * default_props.widgetOrder + default_props.sectionVisibility.
 * Gelesen vom Frontend via OrderedSections (components/site/ordered-sections.tsx).
 */
export async function savePageSectionSettings(
  slug: string,
  order: string[],
  enabledMap: Record<string, { enabled: boolean; enabledMobile: boolean; enabledDesktop: boolean }>,
): Promise<{ error: string | null }> {
  try {
    const [row] = await db
      .select({ defaultProps: pagesTable.defaultProps })
      .from(pagesTable)
      .where(eq(pagesTable.slug, slug))
      .limit(1);
    if (!row) return { error: `Seite "${slug}" nicht gefunden.` };

    const current = normalizeJsonObject(row.defaultProps);
    const currentVisibility =
      current.sectionVisibility && typeof current.sectionVisibility === "object" && !Array.isArray(current.sectionVisibility)
        ? (current.sectionVisibility as Record<string, unknown>)
        : {};

    const updated: Record<string, unknown> = {
      ...current,
      widgetOrder: order,
      sectionVisibility: { ...currentVisibility, ...enabledMap },
    };

    await db
      .update(pagesTable)
      .set({ defaultProps: updated })
      .where(eq(pagesTable.slug, slug));

    revalidateBuilderRoutes(slug);
    return { error: null };
  } catch (err) {
    console.error(`[page-editor-data] savePageSectionSettings(${slug}) failed:`, err);
    return { error: dbError(err) };
  }
}
