import type { PageSchema } from "./types";
import { CHROME_SCHEMA } from "../home/chrome";
import { HERO_SPLIT_SCHEMA } from "../home/hero-split";
import { HERO_INTRO_SCHEMA } from "../home/hero-intro";
import { LOGOS_SCHEMA } from "../home/logos";
import { ZIELGRUPPEN_SCHEMA } from "../home/zielgruppen";
import { LEISTUNGEN_SCHEMA } from "../home/leistungen";
import { PORTFOLIO_SCHEMA } from "../home/portfolio";
import { KENNZAHLEN_SCHEMA } from "../home/kennzahlen";
import { STIMMEN_SCHEMA } from "../home/stimmen";
import { FAQ_KURZ_SCHEMA } from "../home/faq";

// Struktur: je Abschnitt eine Gruppe, definiert neben ihrem Default in lib/site/home/.
// Der Kontaktabschnitt am Ende wird auf der Seite „kontakt" gepflegt.
export const HOME_SCHEMA: PageSchema = {
  chrome: CHROME_SCHEMA,
  heroSplit: HERO_SPLIT_SCHEMA,
  heroIntro: HERO_INTRO_SCHEMA,
  logos: LOGOS_SCHEMA,
  zielgruppen: ZIELGRUPPEN_SCHEMA,
  leistungen: LEISTUNGEN_SCHEMA,
  portfolio: PORTFOLIO_SCHEMA,
  kennzahlen: KENNZAHLEN_SCHEMA,
  stimmen: STIMMEN_SCHEMA,
  faqKurz: FAQ_KURZ_SCHEMA,
};
