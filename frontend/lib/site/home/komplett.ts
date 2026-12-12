// Startseite, Abschnitt „Komplett-Betreuung“ (Entwurf: sections/komplett-betreuung.html).

import { group, image, longtext, repeater, select, text } from "../schemas/fields";


export type KomplettItem = { icon: string; title: string; text: string };

export type KomplettContent = {
  eyebrow: string;
  title: string;
  lead: string;
  imageSrc: string;
  imageAlt: string;
  items: KomplettItem[];
  note: string;
  ctaLabel: string;
  ctaHref: string;
  /** Vorauswahl im Kontaktformular (data-select-inquiry / data-paket-label). */
  ctaInquiry: string;
  ctaPaket: string;
};

export const KOMPLETT_DEFAULTS: KomplettContent = {
  eyebrow: "Komplett-Betreuung",
  title: "Sie lehnen sich zurück. Ich übernehme den Rest.",
  lead: "Auf Wunsch kümmere ich mich neben dem Dreh um Ihren gesamten Kanal. Sie konzentrieren sich auf Ihr Geschäft, Ihr Social Media läuft trotzdem, regelmäßig und professionell.",
  imageSrc: "/assets/fotos/w34-komplett-betreuung.webp",
  imageAlt: "Tobiasz Smith und Kunde lachend am Set",
  items: [
    { icon: "video", title: "Dreh und Schnitt", text: "Fertige Videos in Serie, im Format für jede Plattform." },
    { icon: "pen", title: "Captions und Hashtags", text: "Texte, die zu Ihrer Marke passen und gefunden werden." },
    { icon: "calendar", title: "Posting und Redaktionsplan", text: "Ihre Videos erscheinen pünktlich, das Hochladen übernehme ich." },
    { icon: "target", title: "Meta Ads (optional)", text: "Werbeanzeigen auf Instagram und Facebook, damit Ihre Videos genau die richtigen Menschen erreichen." },
  ],
  note: "Das Werbebudget für Meta Ads wird separat und direkt von Ihnen bezahlt.",
  ctaLabel: "Komplett-Betreuung anfragen",
  ctaHref: "#kontakt",
  ctaInquiry: "Unternehmen",
  ctaPaket: "Komplett-Betreuung",
};

const ICON_OPTIONS = [
  { value: "video", label: "Kamera" },
  { value: "pen", label: "Stift" },
  { value: "calendar", label: "Kalender" },
  { value: "target", label: "Zielscheibe" },
];

export const KOMPLETT_SCHEMA = group(80, "Komplett-Betreuung", {
  eyebrow: text(10, "Über-Zeile"),
  title: text(20, "Überschrift"),
  lead: longtext(30, "Einleitung"),
  imageSrc: image(40, "Foto"),
  imageAlt: text(50, "Bildbeschreibung", { advanced: true }),
  items: repeater(60, "Leistungen", "title", {
    icon: select(10, "Symbol", ICON_OPTIONS),
    title: text(20, "Titel"),
    text: longtext(30, "Text"),
  }),
  note: text(70, "Hinweis unter den Leistungen"),
  ctaLabel: text(80, "Button, Beschriftung"),
  ctaHref: text(90, "Button, Ziel", { advanced: true }),
  ctaInquiry: text(100, "Kontaktformular, Vorauswahl Anfrage", { advanced: true }),
  ctaPaket: text(110, "Kontaktformular, Paket-Hinweis", { advanced: true }),
});
