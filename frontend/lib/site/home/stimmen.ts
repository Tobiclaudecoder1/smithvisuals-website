// Startseite, Kundenstimmen mit Logo-Auswahl (Entwurf: sections/testimonials.html,
// js/testimonials-showcase.js).

import { group, image, longtext, repeater, text } from "../schemas/fields";

export type Stimme = { quote: string; author: string; branch: string; logo: string; logoAlt: string };
export type StimmenPhoto = { src: string; alt: string };

export type StimmenContent = {
  title: string;
  photos: StimmenPhoto[];
  items: Stimme[];
  ctaLabel: string;
  ctaHref: string;
};

export const STIMMEN_DEFAULTS: StimmenContent = {
  title: "Vom Autohaus bis zur Flugschule.",
  photos: [
    { src: "/assets/fotos/w02-mein-ablauf-candid.webp", alt: "Tobiasz Smith lachend mit Kamera beim Dreh für ESN" },
    { src: "/assets/fotos/w16-usp-batch-produktion.webp", alt: "Teamfoto-Dreh vor der ESN-Fotowand mit Live-Monitor" },
    { src: "/assets/fotos/w06-ausbildungsbetriebe.webp", alt: "Interview-Dreh mit Auszubildenden am Besprechungstisch" },
  ],
  items: [
    {
      quote: "Mega, wie professionell, sympathisch gut und so unkompliziert mit dir zu arbeiten ist.",
      author: "Carlution",
      branch: "Marketing für Autohäuser · Partner der RTL AdAlliance",
      logo: "/assets/logos/carlution-rtl.svg",
      logoAlt: "Carlution",
    },
    {
      quote:
        "Smith Visuals hat für uns am Flugplatz Bonn-Hangelar ein komplettes visuelles Konzept umgesetzt, ein großes Projekt mit drei vollen Drehtagen, das den Imagefilm, das Hero-Video sowie sämtliche Fotos umfasste, die heute unsere gesamte Website prägen. Besonders beeindruckend waren die Air-to-Air-Aufnahmen, bei denen aus einem Flugzeug heraus ein anderes im Flug gefilmt und fotografiert wurde, technisch und logistisch eine echte Herausforderung, die perfekt gemeistert wurde.",
      author: "Advanced Aviation Training",
      branch: "Flugschule · Bonn-Hangelar",
      logo: "/assets/logos/aat-logo.svg",
      logoAlt: "Advanced Aviation Training Logo",
    },
    {
      quote: "Gleiche Denkweise, gleiche Ideen: Zusammen macht's einfach mehr Spaß!",
      author: "Autohaus Brucker",
      branch: "Mitarbeiter · Toyota-Händler, Pfullendorf",
      logo: "/assets/logos/autohaus-brucker.webp",
      logoAlt: "Autohaus Brucker",
    },
    {
      quote:
        "Acht Imagefilme an nur einem Drehtag: Das hat unsere Erwartungen weit übertroffen. Tobiasz hat Schüler wie Lehrkräfte mit einer unglaublichen Ruhe und Professionalität durch den Dreh geführt.",
      author: "Berufskolleg Bleibergquelle",
      branch: "Berufskolleg & Fachschule · Velbert",
      logo: "/assets/logos/berufskolleg-bleibergquelle.webp",
      logoAlt: "Berufskolleg Bleibergquelle",
    },
    {
      quote:
        "Die Ästhetik und die Details bei unseren Uhren und Schmuckstücken wurden perfekt eingefangen. Ob für Social Media oder Print: Das Bild- und Videomaterial hebt unsere Marke auf ein ganz neues Level.",
      author: "Velten & Tönnies",
      branch: "Juweliere & Uhrmacher · Bonn",
      logo: "/assets/logos/velten-toennies.webp",
      logoAlt: "Velten & Tönnies Juweliere",
    },
  ],
  ctaLabel: "Ihr Logo hier?",
  ctaHref: "#kontakt",
};

export const STIMMEN_SCHEMA = group(
  120,
  "Kundenstimmen",
  {
    title: text(10, "Überschrift"),
    photos: repeater(20, "Fotos neben der Überschrift", "alt", {
      src: image(10, "Foto"),
      alt: text(20, "Bildbeschreibung"),
    }),
    items: repeater(30, "Stimmen", "author", {
      quote: longtext(10, "Zitat"),
      author: text(20, "Kunde"),
      branch: text(30, "Zusatz", { description: "Branche, Ort." }),
      logo: image(40, "Logo"),
      logoAlt: text(50, "Logo, Beschreibung", { advanced: true }),
    }),
    ctaLabel: text(40, "Letzte Kachel, Beschriftung", { description: "Leer lassen, um die Kachel auszublenden." }),
    ctaHref: text(50, "Letzte Kachel, Ziel", { advanced: true }),
  },
  { description: "Die Zitate wechseln automatisch; ein Klick auf ein Logo wählt eines aus." },
);
