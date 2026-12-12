import { getPageDefaults } from "@/lib/page-builder/props-store";
import { mergeContent } from "./merge-content";
import { KONTAKT_DEFAULTS, type KontaktContent } from "./home/kontakt";

/**
 * Kontaktabschnitt mit Anfrageformular, gepflegt auf der Seite „kontakt"
 * (Gruppe `kontakt`). Startseite und Unterseiten enden mit demselben Abschnitt,
 * damit jeder Link auf #kontakt und jede Paket-Vorauswahl auf der Seite bleibt.
 * Die Events-Seite hat eine eigene Fassung.
 */
export async function getKontaktSection(): Promise<KontaktContent> {
  const { props } = await getPageDefaults("kontakt");
  return mergeContent(KONTAKT_DEFAULTS, (props ?? {}).kontakt);
}
