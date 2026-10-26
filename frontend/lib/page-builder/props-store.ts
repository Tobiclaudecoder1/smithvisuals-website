import { eq } from "drizzle-orm";
import { unstable_cache } from "next/cache";
import { db } from "@/lib/db/client";
import { pages } from "@/lib/db/schema/pages";
import { BUILDER_PAGES_TAG, builderPageTag } from "./cache";
import { resolvePageSchema } from "@/lib/site/schemas";
import {
  isJsonObject,
  mergeJsonObjects,
  normalizePageTargetKey,
} from "./props-helpers";
import { getLocale } from "@/lib/i18n/locale";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";

function normalizePropsObject(value: unknown): Record<string, unknown> {
  if (isJsonObject(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}

/**
 * Overlay the locale-specific props variant on top of the German base so any
 * key that has no translation yet falls back to German. `i18nMap` is the
 * `default_props_i18n` JSONB column — a map of `{ en: {...}, tr: {...}, … }`.
 * Returns the base unchanged for the default (German) locale or when no variant
 * exists for the requested locale.
 */
function resolveLocaleProps(
  base: Record<string, unknown>,
  i18nMap: unknown,
  locale: Locale,
): Record<string, unknown> {
  if (locale === DEFAULT_LOCALE) return base;
  if (!isJsonObject(i18nMap)) return base;
  const variant = (i18nMap as Record<string, unknown>)[locale];
  if (!isJsonObject(variant) || Object.keys(variant).length === 0) {
    return base;
  }
  return mergeJsonObjects(base, variant) as Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Page defaults — reads directly from pages.default_props
// ---------------------------------------------------------------------------

async function fetchPageDefaultsUncached(
  slug: string,
  locale: Locale,
): Promise<{
  props: Record<string, unknown>;
  schema: Record<string, unknown>;
}> {
  const [row] = await db
    .select({
      defaultProps: pages.defaultProps,
      defaultPropsI18n: pages.defaultPropsI18n,
      defaultPropsSchema: pages.defaultPropsSchema,
    })
    .from(pages)
    .where(eq(pages.slug, slug))
    .limit(1);

  const base = normalizePropsObject(row?.defaultProps);
  const props = resolveLocaleProps(base, row?.defaultPropsI18n, locale);
  return { props, schema: resolvePageSchema(slug, row?.defaultPropsSchema, props) };
}

export async function getPageDefaults(
  slug: string,
  localeArg?: Locale,
): Promise<{
  props: Record<string, unknown>;
  schema: Record<string, unknown>;
}> {
  const locale = localeArg ?? (await getLocale());
  const normalizedSlug = normalizePageTargetKey(slug);
  const readCached = unstable_cache(
    () => fetchPageDefaultsUncached(normalizedSlug, locale),
    ["page-defaults-v5", normalizedSlug, locale],
    {
      tags: [BUILDER_PAGES_TAG, builderPageTag(normalizedSlug)],
    },
  );

  return readCached();
}

