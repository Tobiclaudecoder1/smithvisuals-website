import "server-only";
import { cookies, headers } from "next/headers";
import { LOCALE_COOKIE, isLocale, normalizeLocale, type Locale } from "./config";

/** Header proxy.ts sets from a URL locale prefix (e.g. /tr/…). */
const LOCALE_HEADER = "x-next-locale";

/**
 * Resolve the active locale for the current request.
 *
 * Priority: the URL prefix (set by proxy.ts as the `x-next-locale` header for
 * prefixed routes like /tr/…) wins, so each per-locale URL renders its language
 * regardless of cookie. Bare German URLs have no prefix → fall back to the
 * NEXT_LOCALE cookie, then the default. This keeps German on the root URLs.
 *
 * IMPORTANT: reading headers/cookies opts the route into dynamic rendering.
 * Never call this inside an `unstable_cache` callback — read it first and pass
 * the result in as part of the cache key (see lib/page-builder/props-store.ts).
 */
export async function getLocale(): Promise<Locale> {
  const fromUrl = (await headers()).get(LOCALE_HEADER);
  if (isLocale(fromUrl)) return fromUrl;
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}
