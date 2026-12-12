// Startseite: „Ihre Kunden sind auf Instagram.“ – Bild mit Etikett, Text, Button.
import { group, image, longtext, text } from "../schemas/fields";

export type ChanceContent = {
  title: string;
  titleAccent: string;
  text: string;
  ctaLabel: string;
  ctaHref: string;
  ctaInquiry: string;
  imageSrc: string;
  imageAlt: string;
  badgeStrong: string;
  badgeText: string;
};

export const CHANCE_DEFAULTS: ChanceContent = {
  title: "Ihre Kunden sind auf Instagram.",
  titleAccent: "Zeigen Sie ihnen, wer Sie sind.",
  text: "Kunden und Partner entscheiden heute per Smartphone. Wer regelmäßig zeigt, was hinter dem Namen steckt, bleibt im Kopf. Im Alltag fehlt dafür meist die Zeit. Genau da setze ich an: ein Drehtag, und Ihr Kanal läuft für Monate.",
  ctaLabel: "Kostenfreies Erstgespräch",
  ctaHref: "#kontakt",
  ctaInquiry: "Unternehmen",
  imageSrc: "/assets/fotos/w10-die-chance-paneltalk.webp",
  imageAlt: "Panel-Talk-Dreh mit zwei Kameras und Licht-Setup",
  badgeStrong: "40 Videos",
  badgeText: "an einem Drehtag",
};

export const CHANCE_SCHEMA = group(60, "Instagram-Abschnitt", {
  title: text(10, "Überschrift, weißer Teil"),
  titleAccent: text(20, "Überschrift, roter Teil"),
  text: longtext(30, "Text"),
  ctaLabel: text(40, "Button, Beschriftung"),
  ctaHref: text(50, "Button, Ziel", { advanced: true }),
  ctaInquiry: text(60, "Button, Vorauswahl im Kontaktformular", { advanced: true }),
  imageSrc: image(70, "Bild", { description: "Hochformat, liegt rechts hinter dem Text." }),
  imageAlt: text(80, "Bildbeschreibung", { advanced: true }),
  badgeStrong: text(90, "Etikett, fetter Teil"),
  badgeText: text(100, "Etikett, Rest"),
});
