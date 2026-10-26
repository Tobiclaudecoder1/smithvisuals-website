import { de } from "./dictionaries/de";
import type { Locale } from "./config";

/** The message shape, derived from the German dictionary (source of truth). */
export type Dictionary = typeof de;

// One entry per LOCALES member. The other nine dictionaries (en, tr, ru, ar,
// uk, pl, zh, ja, ko) still live under ./dictionaries — wire them back up here
// when their locale is re-enabled in config.ts (see docs/i18n.md).
const DICTIONARIES: Record<Locale, Dictionary> = { de };

/** Synchronous dictionary lookup when the locale is already known. */
export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale] ?? de;
}
