import { unstable_cache } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pageSeo } from "@/lib/db/schema/pages";
import { SITE_NAME } from "@/lib/brand-config";
import { resolveSiteUrl } from "@/lib/site-url";
import type { PageSeo } from "./types";
import { SEO_TAG, seoRouteTag } from "./cache";
import type { Metadata } from "next";
import { LOCALES, DEFAULT_LOCALE, IS_MULTILINGUAL, LOCALE_HTML_LANG, LOCALE_OG_LOCALE } from "@/lib/i18n/config";
import { getLocale } from "@/lib/i18n/locale";

type PageSeoRow = typeof pageSeo.$inferSelect;

/**
 * Drizzle camelCase row → the snake_case shape supabase returned. Callers (and
 * the SEO admin client component) read the snake_case keys, so keep them.
 *
 * AUTHZ: page_seo RLS was "Anyone can read page SEO" (SELECT, qual true) plus an
 * admin-only ALL policy for writes. Reads therefore need no filter; every write
 * path is behind requireAdminAccess() in its server action.
 */
export function toPageSeo(row: PageSeoRow): PageSeo {
  return {
    id: row.id,
    route: row.route,
    meta_title: row.metaTitle,
    meta_description: row.metaDescription,
    og_title: row.ogTitle,
    og_description: row.ogDescription,
    og_image_url: row.ogImageUrl,
    canonical_url: row.canonicalUrl,
    no_index: row.noIndex,
    structured_data: row.structuredData,
    focus_keyword: row.focusKeyword,
    focus_keyword_synonyms: row.focusKeywordSynonyms,
    robots_meta: row.robotsMeta,
    schema_type: row.schemaType,
    updated_at: row.updatedAt.toISOString(),
  };
}

export async function getPageSeo(route: string): Promise<PageSeo | null> {
  const fetcher = unstable_cache(
    async () => {
      const [row] = await db
        .select()
        .from(pageSeo)
        .where(eq(pageSeo.route, route))
        .limit(1);
      return row ? toPageSeo(row) : null;
    },
    [`page-seo-${route}`],
    { tags: [SEO_TAG, seoRouteTag(route)], revalidate: 600 },
  );
  return fetcher();
}



export type BuildMetadataExtras = {
  /** Route path used for canonical URL — e.g. "/about-me". */
  route?: string;
  /** Comma-separated or array keywords. */
  keywords?: string | string[];
  /** Override OG image. Falls back to DB value, then site default. */
  ogImage?: string;
  /** OG type — defaults to "website". Use "profile" for /about-me. */
  ogType?: "website" | "article" | "profile" | "book";
  /** Fallback metadata used when DB has no entry. */
  fallback?: Partial<Metadata> & { keywords?: string | string[] };
  /** Shorthand for fallback.title (backward compat with older call sites). */
  title?: Metadata["title"];
  /** Shorthand for fallback.description (backward compat with older call sites). */
  description?: string;
};

function asKeywordArray(
  value: string | string[] | null | undefined,
): string[] | undefined {
  if (!value) return undefined;
  if (Array.isArray(value)) return value.filter(Boolean);
  return value
    .split(/[,\n]/)
    .map((k) => k.trim())
    .filter(Boolean);
}

export async function buildMetadata(
  seo: PageSeo | null,
  extras: BuildMetadataExtras = {},
): Promise<Metadata> {
  // Canonical, hreflang und OG-Bild tragen absolute URLs. Die Basis steht erst
  // im Request fest — sonst waere sie in einem geteilten Image fuer alle
  // Instanzen dieselbe.
  const [locale, SITE_URL] = await Promise.all([getLocale(), resolveSiteUrl()]);
  const DEFAULT_OG = `${SITE_URL}/og-image.png`;
  const fallback = extras.fallback ?? {};
  const title =
    seo?.meta_title ??
    (fallback.title as string | undefined) ??
    (extras.title as string | undefined) ??
    SITE_NAME;
  const description =
    seo?.meta_description ??
    (fallback.description as string | undefined) ??
    extras.description;

  const keywords =
    asKeywordArray(extras.keywords) ??
    asKeywordArray(seo?.focus_keyword_synonyms) ??
    asKeywordArray(seo?.focus_keyword) ??
    asKeywordArray(fallback.keywords);

  const ogImage = extras.ogImage ?? seo?.og_image_url ?? DEFAULT_OG;
  const ogTitle = seo?.og_title ?? title;
  const ogDescription = seo?.og_description ?? description ?? undefined;

  const route = extras.route;
  const tail = route && route !== "/" ? route : "";
  // Self-referential canonical: each locale points at ITS OWN URL, not the bare
  // German one. A locale-blind canonical (every /en/… → DE) tells Google the
  // translations are duplicates of the German page and gets them dropped, which
  // wipes out the whole 10-language SEO footprint. A DB canonical_url is only
  // honoured for the default locale (it is authored as the bare DE URL).
  const selfUrl = route
    ? `${SITE_URL}${locale === DEFAULT_LOCALE ? "" : `/${locale}`}${tail}`
    : undefined;
  const canonical =
    locale === DEFAULT_LOCALE ? (seo?.canonical_url ?? selfUrl) : selfUrl;

  // hreflang — one entry per locale. The default locale keeps the bare URL
  // (root), other locales get their /<locale> prefix. Lets search engines
  // associate the translations served on the prefixed URLs (see proxy.ts).
  // Single-locale site → no hreflang and no x-default: there is nothing to
  // alternate between, and pointing them all at German is the SEO liability
  // this replaced.
  const languages: Record<string, string> | undefined = route && IS_MULTILINGUAL
    ? {
        ...Object.fromEntries(
          LOCALES.map((l) => [
            LOCALE_HTML_LANG[l],
            `${SITE_URL}${l === DEFAULT_LOCALE ? "" : `/${l}`}${tail}`,
          ]),
        ),
        "x-default": `${SITE_URL}${tail}`,
      }
    : undefined;

  const robotsMeta = seo?.robots_meta?.trim();
  const robots: Metadata["robots"] = seo?.no_index
    ? { index: false, follow: false }
    : robotsMeta
      ? { index: !/noindex/i.test(robotsMeta), follow: !/nofollow/i.test(robotsMeta) }
      : undefined;

  const metadata: Metadata = {
    title,
    description,
    keywords,
    ...(canonical || languages
      ? { alternates: { ...(canonical ? { canonical } : {}), ...(languages ? { languages } : {}) } }
      : {}),
    openGraph: {
      type: extras.ogType ?? "website",
      locale: LOCALE_OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => LOCALE_OG_LOCALE[l]),
      url: canonical ?? selfUrl ?? undefined,
      siteName: SITE_NAME,
      title: ogTitle,
      description: ogDescription,
      images: [
        {
          url: ogImage,
          width: 1200,
          height: 630,
          alt: ogTitle,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: ogTitle,
      description: ogDescription,
      images: [ogImage],
    },
    ...(robots ? { robots } : {}),
  };

  return metadata;
}
