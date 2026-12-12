// Startseite, Abschnitt „Was ich für Sie produziere“ (Entwurf: sections/services.html, Bento).

import { group, image, longtext, repeater, text } from "../schemas/fields";

export type LeistungCard = {
  title: string;
  text: string;
  imageSrc: string;
  imageAlt: string;
  href: string;
  linkLabel: string;
};

export type LeistungenContent = { title: string; cards: LeistungCard[] };

export const LEISTUNGEN_DEFAULTS: LeistungenContent = {
  title: "Was ich für Sie produziere",
  cards: [
    {
      title: "Social Media Content",
      text: "TikToks, Reels und Karussells, die hängen bleiben.",
      imageSrc: "/assets/fotos/w03-usp-aus-einer-hand.webp",
      imageAlt: "Tobiasz Smith filmt mit Kamera und Softbox beim Content-Dreh für ESN",
      href: "/leistungen#short-form-serie",
      linkLabel: "Mehr zu Social Media Content erfahren",
    },
    {
      title: "Videografie",
      text: "Imagefilme, Testimonials und Drohnenaufnahmen.",
      imageSrc: "/assets/fotos/bento-videografie-rtl.webp",
      imageAlt: "Lachende Gastgeberin beim Kundenevent von Carlution und RTL",
      href: "#portfolio",
      linkLabel: "Mehr zu Videografie erfahren",
    },
    {
      title: "Foto-Shootings",
      text: "Produkt-, Lifestyle- und Corporate-Shootings, druckreif geliefert für Web, Print und Social.",
      imageSrc: "/assets/fotos/bento-foto-shootings.webp",
      imageAlt: "Produkt- und Corporate-Fotografie",
      href: "#kontakt",
      linkLabel: "Mehr zu Foto-Shootings erfahren",
    },
  ],
};

export const LEISTUNGEN_SCHEMA = group(
  90,
  "Leistungen",
  {
    title: text(10, "Überschrift"),
    cards: repeater(20, "Kacheln", "title", {
      title: text(10, "Titel"),
      text: longtext(20, "Text"),
      imageSrc: image(30, "Foto"),
      imageAlt: text(40, "Bildbeschreibung", { advanced: true }),
      href: text(50, "Pfeil, Ziel", { advanced: true }),
      linkLabel: text(60, "Pfeil, Beschriftung für Screenreader", { advanced: true }),
    }),
  },
  { description: "Die erste Kachel wird groß dargestellt." },
);
