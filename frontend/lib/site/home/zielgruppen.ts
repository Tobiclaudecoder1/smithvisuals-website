// Startseite: „Was Video für Sie erreicht“ – drei Karten nach Zielgruppe.
import { group, image, longtext, repeater, text } from "../schemas/fields";

export type ZielgruppeCard = {
  badge: string;
  title: string;
  text: string;
  linkLabel: string;
  href: string;
  /** Beschreibung des Links für Screenreader (Bildlink). */
  mediaLabel: string;
  imageSrc: string;
  imageAlt: string;
  /** CSS object-position des Bildes, z. B. „75% center“. */
  imagePosition: string;
};

export type ZielgruppenContent = { eyebrow: string; title: string; cards: ZielgruppeCard[] };

export const ZIELGRUPPEN_DEFAULTS: ZielgruppenContent = {
  eyebrow: "Ihre Ziele",
  title: "Was Video für Sie erreicht",
  cards: [
    {
      badge: "Unternehmen",
      title: "Mehr Kunden",
      text: "Social-Media-Content in Serie, Imagefilme und Interviews für Unternehmen.",
      linkLabel: "So viel steckt in einem Drehtag",
      href: "/leistungen#short-form-serie",
      mediaLabel: "Mehr Kunden: Zu Short-Form-Content in Serie springen",
      imageSrc: "/assets/fotos/w30-kachel-mehr-kunden.webp",
      imageAlt: "Interview-Set mit Profi-Licht im Showroom eines Autohauses",
      imagePosition: "center center",
    },
    {
      badge: "Events",
      title: "Mehr Wirkung für Ihr Event",
      text: "Aftermovies, Interviews und Vorträge in voller Länge.",
      linkLabel: "Event-Videos entdecken",
      href: "/events",
      mediaLabel: "Mehr Wirkung für Ihr Event: Zur Event-Seite",
      imageSrc: "/assets/fotos/w15-unternehmen-events-hero.webp",
      imageAlt: "Event-Dreh mit Gimbal vor Publikum",
      imagePosition: "75% center",
    },
    {
      badge: "Bildung & Ausbildung",
      title: "Mehr Bewerber",
      text: "Imagefilme, Testimonials und Recruiting-Videos für Bildung und Ausbildung.",
      linkLabel: "Projekt Berufskolleg ansehen",
      href: "/projekte/schule",
      mediaLabel: "Mehr Bewerber: Projekt Berufskolleg Bleibergquelle ansehen",
      imageSrc: "/assets/fotos/w05-bildung-berufskolleg.webp",
      imageAlt: "Berufskolleg Bleibergquelle: Interview-Setup im Klassenraum",
      imagePosition: "center 42%",
    },
  ],
};

export const ZIELGRUPPEN_SCHEMA = group(40, "Ziele nach Zielgruppe", {
  eyebrow: text(10, "Über-Zeile"),
  title: text(20, "Überschrift"),
  cards: repeater(30, "Karten", "title", {
    badge: text(10, "Etikett auf dem Bild"),
    title: text(20, "Titel"),
    text: longtext(30, "Text"),
    linkLabel: text(40, "Link, Beschriftung"),
    href: text(50, "Link, Ziel", { description: "Z. B. /leistungen#short-form-serie, /events oder /projekte/schule." }),
    imageSrc: image(60, "Bild"),
    imageAlt: text(70, "Bildbeschreibung", { advanced: true }),
    imagePosition: text(80, "Bildausschnitt", { description: "CSS object-position, z. B. center 42%.", advanced: true }),
    mediaLabel: text(90, "Beschreibung des Bildlinks (Screenreader)", { advanced: true }),
  }),
});
