// ---------------------------------------------------------------------------
// Leistungen (/leistungen) — Code-Default der Seite „leistungen".
// Die Abschnitte stammen aus dem Entwurf des One-Pagers; jeder hat Typ,
// Default und Schema in lib/site/home/. Am Ende folgt der Kontaktabschnitt
// der Seite „kontakt".
// ---------------------------------------------------------------------------

import { LEISTUNGEN_DEFAULTS, type LeistungenContent } from "./home/leistungen";
import { SHORT_FORM_DEFAULTS, type ShortFormContent } from "./home/short-form";
import { CHANCE_DEFAULTS, type ChanceContent } from "./home/chance";
import { USP_DEFAULTS, type UspContent } from "./home/usp";
import { KOMPLETT_DEFAULTS, type KomplettContent } from "./home/komplett";
import { ABLAUF_DEFAULTS, type AblaufContent } from "./home/ablauf";
import { PAKETE_DEFAULTS, type PaketeContent } from "./home/pakete";

export type LeistungenPageContent = {
  leistungen: LeistungenContent;
  shortForm: ShortFormContent;
  chance: ChanceContent;
  usp: UspContent;
  komplett: KomplettContent;
  ablauf: AblaufContent;
  pakete: PaketeContent;
};

export const LEISTUNGEN_PAGE_DEFAULTS: LeistungenPageContent = {
  leistungen: {
    ...LEISTUNGEN_DEFAULTS,
    cards: LEISTUNGEN_DEFAULTS.cards.map((card) =>
      card.href === "/leistungen#short-form-serie" ? { ...card, href: "#short-form-serie" } : card,
    ),
  },
  shortForm: SHORT_FORM_DEFAULTS,
  chance: CHANCE_DEFAULTS,
  usp: USP_DEFAULTS,
  komplett: KOMPLETT_DEFAULTS,
  ablauf: ABLAUF_DEFAULTS,
  pakete: PAKETE_DEFAULTS,
};
