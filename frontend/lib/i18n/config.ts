// ---------------------------------------------------------------------------
// i18n configuration — single source of truth for supported locales.
//
// Strategy: the default locale (German) is served on the bare root URLs. Every
// additional locale gets a URL prefix (/en/…, /tr/…) so each language has its
// own crawlable, shareable URL; the rewrite + locale resolution happens in
// proxy.ts. The NEXT_LOCALE cookie persists the visitor's choice (and triggers
// the redirect from a bare URL to the prefixed one). See docs/i18n.md.
//
// This list is what the site *promises*: hreflang, sitemap alternates, og
// alternateLocale, the URL prefixes proxy.ts accepts and the language switcher
// all derive from it. Only add a locale once its content is actually
// translated — see docs/i18n.md for the two steps.
// ---------------------------------------------------------------------------

// German only. The chrome dictionaries under ./dictionaries exist for nine more
// languages, but no DB content is translated (nav labels, pages/components
// default_props_i18n, blog posts, legal pages, events, shop are all German), so
// advertising those URLs would serve German under an English/Turkish/… hreflang.
export const LOCALES = ["de"] as const;
export type Locale = (typeof LOCALES)[number];

/** More than one locale served → show the language pickers (site + admin). */
export const IS_MULTILINGUAL: boolean = LOCALES.length > 1;

export const DEFAULT_LOCALE: Locale = "de";

/** Locales that carry a URL prefix (everything except the default). */
export const SECONDARY_LOCALES: readonly Locale[] = LOCALES.filter(
  (l) => l !== DEFAULT_LOCALE,
);

/** Cookie name. Matches the de-facto Next.js convention. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

/** One year, so the visitor's choice sticks. */
export const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

/**
 * Per-locale presentation data. One entry per LOCALES member — the map types
 * below keep them in lockstep, so adding a locale is a compile error until all
 * of them are filled in. Ready-made values for the nine currently disabled
 * languages: docs/i18n.md.
 */

/** Native language names, shown in the language switcher menu. */
export const LOCALE_LABELS: Record<Locale, string> = {
  de: "Deutsch",
};

/** Short label for compact UI (e.g. the header switcher). */
export const LOCALE_SHORT_LABELS: Record<Locale, string> = {
  de: "DE",
};

/** BCP-47 tag for the <html lang> attribute and SEO. */
export const LOCALE_HTML_LANG: Record<Locale, string> = {
  de: "de-DE",
};

/** Open Graph locale tag (language_TERRITORY) for og:locale per locale. */
export const LOCALE_OG_LOCALE: Record<Locale, string> = {
  de: "de_DE",
};

/** Text direction for the <html dir> attribute (Arabic & co. are rtl). */
export const LOCALE_DIR: Record<Locale, "ltr" | "rtl"> = {
  de: "ltr",
};

/** a11y: "skip to main content" link label, shown to keyboard/AT users. */
export const SKIP_TO_CONTENT_LABEL: Record<Locale, string> = {
  de: "Zum Inhalt springen",
};

export function isLocale(value: unknown): value is Locale {
  return (
    typeof value === "string" && (LOCALES as readonly string[]).includes(value)
  );
}

export function normalizeLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}
