// ---------------------------------------------------------------------------
// Über mich (/ueber-mich) — Code-Default der Seite „ueber-mich".
// Der Key `film` (statt „herzensprojekt") ist Absicht: die alte Fassung der
// Seite speicherte unter „herzensprojekt" eine andere Form.
// ---------------------------------------------------------------------------

import { UEBER_MICH_DEFAULTS, type UeberMichContent } from "./home/ueber-mich";
import { HERZENSPROJEKT_DEFAULTS, type HerzensprojektContent } from "./home/herzensprojekt";

export type UeberMichPageContent = {
  ueberMich: UeberMichContent;
  film: HerzensprojektContent;
};

export const UEBER_MICH_PAGE_DEFAULTS: UeberMichPageContent = {
  ueberMich: UEBER_MICH_DEFAULTS,
  film: HERZENSPROJEKT_DEFAULTS,
};
