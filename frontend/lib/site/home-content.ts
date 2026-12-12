// ---------------------------------------------------------------------------
// Startseite — Code-Default der Seite „home" (Entwurf des Kunden). Die
// ausführlichen Abschnitte liegen auf /leistungen, /ueber-mich und /faq.
//
// Jeder Abschnitt hat seine eigene Datei unter lib/site/home/: Typ, Default
// und Editor-Schema stehen dort beisammen. Hier werden sie nur gebündelt.
// Editierbar unter /admin/seiten/home.
// ---------------------------------------------------------------------------

import { CHROME_DEFAULTS, type ChromeContent } from "./home/chrome";
import { HERO_SPLIT_DEFAULTS, type HeroSplitContent } from "./home/hero-split";
import { HERO_INTRO_DEFAULTS, type HeroIntroContent } from "./home/hero-intro";
import { LOGOS_DEFAULTS, type LogosContent } from "./home/logos";
import { ZIELGRUPPEN_DEFAULTS, type ZielgruppenContent } from "./home/zielgruppen";
import { LEISTUNGEN_DEFAULTS, type LeistungenContent } from "./home/leistungen";
import { PORTFOLIO_DEFAULTS, type PortfolioContent } from "./home/portfolio";
import { KENNZAHLEN_DEFAULTS, type KennzahlenContent } from "./home/kennzahlen";
import { STIMMEN_DEFAULTS, type StimmenContent } from "./home/stimmen";
import { FAQ_KURZ_DEFAULTS, type FaqKurzContent } from "./home/faq";

export type HomeContent = {
  chrome: ChromeContent;
  heroSplit: HeroSplitContent;
  heroIntro: HeroIntroContent;
  logos: LogosContent;
  zielgruppen: ZielgruppenContent;
  leistungen: LeistungenContent;
  portfolio: PortfolioContent;
  kennzahlen: KennzahlenContent;
  stimmen: StimmenContent;
  faqKurz: FaqKurzContent;
};

export const HOME_DEFAULTS: HomeContent = {
  chrome: CHROME_DEFAULTS,
  heroSplit: HERO_SPLIT_DEFAULTS,
  heroIntro: HERO_INTRO_DEFAULTS,
  logos: LOGOS_DEFAULTS,
  zielgruppen: ZIELGRUPPEN_DEFAULTS,
  leistungen: LEISTUNGEN_DEFAULTS,
  portfolio: PORTFOLIO_DEFAULTS,
  kennzahlen: KENNZAHLEN_DEFAULTS,
  stimmen: STIMMEN_DEFAULTS,
  faqKurz: FAQ_KURZ_DEFAULTS,
};
