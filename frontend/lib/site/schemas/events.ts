import type { PageSchema } from "./types";
import { group, image, longtext, repeater, text, textList } from "./fields";
import { PORTFOLIO_SCHEMA } from "../home/portfolio";
import { PAKETE_SCHEMA } from "../home/pakete";
import { FAQ_SCHEMA } from "../home/faq";
import { KONTAKT_SCHEMA } from "../home/kontakt";

// Events-Seite. Referenzen, Paket, FAQ und Kontakt sind dieselben Abschnitte
// wie auf der Startseite und haben deshalb dasselbe Schema.
export const EVENTS_SCHEMA: PageSchema = {
  hero: group(10, "Kopfbereich", {
    badge: text(10, "Etikett"),
    title: text(20, "Überschrift"),
    titleAccent: text(30, "Überschrift, roter Teil"),
    lead: longtext(40, "Einleitung"),
    ctaLabel: text(50, "Button"),
    imageSrc: image(60, "Hintergrundbild"),
    imageAlt: text(70, "Bildbeschreibung", { advanced: true }),
  }),
  formate: group(20, "Formate", {
    eyebrow: text(10, "Über-Zeile"),
    title: text(20, "Überschrift"),
    lead: longtext(30, "Info-Text", { description: "Erscheint als Tooltip am i-Symbol neben der Überschrift. Leer lassen blendet das Symbol aus." }),
    cards: repeater(40, "Formate", "title", {
      title: text(10, "Titel"),
      text: longtext(20, "Text"),
    }),
    imageSrc: image(50, "Bild neben den Vorteilen"),
    imageAlt: text(60, "Bildbeschreibung", { advanced: true }),
    benefitsTitle: text(70, "Vorteile, Überschrift"),
    benefits: textList(80, "Vorteile"),
  }),
  referenzen: { ...PORTFOLIO_SCHEMA, order: 30, label: "Referenzen" },
  paket: { ...PAKETE_SCHEMA, order: 40, label: "Event-Paket" },
  faq: { ...FAQ_SCHEMA, order: 50, label: "Häufige Fragen" },
  kontakt: { ...KONTAKT_SCHEMA, order: 60, label: "Kontakt" },
};
