import "server-only";
import { getLocale } from "./locale";
import { getDictionary, type Dictionary } from "./dictionary";
import type { Locale } from "./config";

/**
 * Convenience for server components: resolve the active locale and its UI
 * dictionary in one call.
 *
 *   const { locale, t } = await getServerI18n();
 *   <button>{t.common.contact}</button>
 */
export async function getServerI18n(): Promise<{
  locale: Locale;
  t: Dictionary;
}> {
  const locale = await getLocale();
  return { locale, t: getDictionary(locale) };
}
