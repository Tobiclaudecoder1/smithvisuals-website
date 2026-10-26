/**
 * Betreiber-Profil für den Impressum-/AGB-Generator. Eine Zeile in
 * `system_settings` unter dem Schlüssel `legal_profile` — dasselbe Muster wie
 * `site_theme` und `cookie_banner`.
 *
 * Bewusst getrennt von lib/legal/generator.ts: der Generator bleibt eine reine
 * Funktion ohne Datenbank-Import und ist damit im Check-Skript aufrufbar.
 */
import { getSetting, setSetting } from "@/lib/settings/settings-store";
import {
  EMPTY_LEGAL_PROFILE,
  sanitizeLegalProfile,
  type LegalProfile,
} from "@/lib/legal/generator";

const LEGAL_PROFILE_KEY = "legal_profile";

/** Nie werfend: fehlt die Zeile oder ist die DB weg, kommt ein leeres Profil. */
export async function getLegalProfile(): Promise<LegalProfile> {
  try {
    return sanitizeLegalProfile(await getSetting<unknown>(LEGAL_PROFILE_KEY));
  } catch {
    return { ...EMPTY_LEGAL_PROFILE };
  }
}

/** Achtung: guarded NICHT. Aufrufer muss requireAdminAccess() gemacht haben. */
export async function saveLegalProfile(
  profile: LegalProfile,
): Promise<{ error: string | null }> {
  // Kommt über eine Server Action, also ungeprüft von aussen — der Typ sagt nichts.
  return setSetting(LEGAL_PROFILE_KEY, sanitizeLegalProfile(profile));
}
