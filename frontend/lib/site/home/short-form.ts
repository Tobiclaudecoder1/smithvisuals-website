// Startseite: „So viel steckt in einem Drehtag.“ – Kennzahlen und interaktiver Ablauf.
import { group, image, imageList, longtext, repeater, text } from "../schemas/fields";

export type ShortFormStat = { value: string; reference: string };

export type ShortFormContent = {
  eyebrow: string;
  title: string;
  stats: ShortFormStat[];
  lead: string;
  stepPlan: string;
  stepShoot: string;
  stepPost: string;
  ctaLabel: string;
  ctaHref: string;
  ctaPaket: string;
  ctaInquiry: string;
  planImage: string;
  planImageAlt: string;
  shootImage: string;
  shootImageAlt: string;
  planThumbs: string[];
  stageBadge: string;
};

export const SHORT_FORM_DEFAULTS: ShortFormContent = {
  eyebrow: "Short-Form-Content in Serie",
  title: "So viel steckt in einem Drehtag.",
  stats: [
    { value: "28 Videos", reference: "in 4 Stunden · Carlution" },
    { value: "40 Videos", reference: "in 8 Stunden · Carlution" },
    { value: "8 Imagefilme", reference: "an einem Drehtag · Berufskolleg" },
  ],
  lead: "Wir legen vorab Themen und Skripte fest, drehen alles an einem Tag am Stück, und Sie erhalten fertige Hochformat-Videos für Wochen: für Instagram, TikTok und LinkedIn.",
  stepPlan: "Themen und Skripte festlegen",
  stepShoot: "Ein Drehtag, alle Videos am Stück",
  stepPost: "Fertige Videos, bereit zum Posten",
  ctaLabel: "Content-Partner werden",
  ctaHref: "#paket-content-partner",
  ctaPaket: "Content-Partner",
  ctaInquiry: "Unternehmen",
  planImage: "/assets/fotos/w28-usp-klare-planung-skript.webp",
  planImageAlt: "Skript-Besprechung am Set: Ablauf und Texte werden vor dem Dreh abgestimmt",
  shootImage: "/assets/fotos/w32-projekt-autohaus-brucker-dreh.webp",
  shootImageAlt: "Batch-Drehtag vor einem Autohaus: Aufnahme mit Gimbal am Fahrzeug",
  planThumbs: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => `/assets/shortform/plan/p${n}.webp`),
  stageBadge: "Ein Drehtag · Content für Monate",
};

export const SHORT_FORM_SCHEMA = group(50, "Ein Drehtag (Short-Form in Serie)", {
  eyebrow: text(10, "Über-Zeile"),
  title: text(20, "Überschrift"),
  stats: repeater(30, "Kennzahlen", "value", {
    value: text(10, "Wert", { description: "Z. B. 28 Videos" }),
    reference: text(20, "Bezug", { description: "Z. B. in 4 Stunden · Carlution" }),
  }),
  lead: longtext(40, "Text"),
  stepPlan: text(50, "Schritt Planung"),
  stepShoot: text(60, "Schritt Drehtag"),
  stepPost: text(70, "Schritt Veröffentlichen"),
  ctaLabel: text(80, "Button, Beschriftung"),
  ctaHref: text(90, "Button, Ziel", { advanced: true }),
  ctaPaket: text(100, "Button, vorgewähltes Paket", { advanced: true }),
  ctaInquiry: text(110, "Button, Vorauswahl im Kontaktformular", { advanced: true }),
  planImage: image(120, "Bild Planung"),
  planImageAlt: text(130, "Bild Planung, Beschreibung", { advanced: true }),
  shootImage: image(140, "Bild Drehtag", { description: "Hochformat." }),
  shootImageAlt: text(150, "Bild Drehtag, Beschreibung", { advanced: true }),
  planThumbs: imageList(160, "Vorschaubilder im Content-Plan", { description: "Acht Hochformat-Bilder (9:16)." }),
  stageBadge: text(170, "Etikett im letzten Schritt"),
});
