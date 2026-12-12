// Startseite, Abschnitt „Ausgewählte Projekte“ (Entwurf: sections/portfolio.html).

import { group, image, longtext, repeater, text, video } from "../schemas/fields";

export type PortfolioCard = {
  title: string;
  tag: string;
  sub: string;
  text: string;
  href: string;
  /** Stummer Loop; leer = nur Foto. */
  videoSrc: string;
  /** Standbild des Loops bzw. Foto der Karte. */
  imageSrc: string;
  imageAlt: string;
  imagePosition: string;
  /** Leerzeichen-getrennte Kategorien für die Auswahl im Kopfbereich (batch, event, podcast, imagefilm). */
  categories: string;
};

export type PortfolioContent = {
  eyebrow: string;
  title: string;
  lead: string;
  cards: PortfolioCard[];
  moreLabel: string;
  showAllLabel: string;
  ctaLabel: string;
  ctaHref: string;
  /** Zweiter Button, z. B. zur Projektübersicht; leer = keiner. */
  allLabel: string;
  allHref: string;
};

export const PORTFOLIO_DEFAULTS: PortfolioContent = {
  eyebrow: "Referenzen",
  title: "Ausgewählte Projekte",
  lead: "Short-Form-Content in Serie, Event-Videos, Podcasts und Imagefilme für Unternehmen. Aus Köln und Bonn, deutschlandweit.",
  cards: [
    {
      title: "Carlution Batch-Produktion",
      tag: "Batch-Produktion",
      sub: "28 Videos in 4 Std. & 40 Videos in 8 Std.",
      text: "Zwei strukturierte Batch-Drehs für Carlution: fertiger Social-Media-Content für Monate.",
      href: "/projekte/carlution-batch",
      videoSrc: "/assets/portfolio/loops/carlution-batch-loop.mp4",
      imageSrc: "/assets/portfolio/loops/carlution-batch-poster.webp",
      imageAlt: "Ausschnitte aus der Carlution-Batch-Produktion bei Autohaus Bach",
      imagePosition: "",
      categories: "batch",
    },
    {
      title: "Carlution x RTL Event",
      tag: "Event",
      sub: "Vorträge, Interviews & Recap-Video",
      text: "Für das gemeinsame Kundenevent von Carlution und RTL in Köln habe ich Vorträge, Gäste-Interviews und ein Recap-Video produziert. Daraus ist eine fortlaufende Zusammenarbeit mit weiteren Produktionen entstanden.",
      href: "/projekte/carlution-rtl",
      videoSrc: "/assets/portfolio/loops/carlution-rtl-loop.mp4",
      imageSrc: "/assets/portfolio/loops/carlution-rtl-poster.webp",
      imageAlt: "Ausschnitt aus dem Recap-Video des Carlution x RTL Events",
      imagePosition: "",
      categories: "event podcast",
    },
    {
      title: "Autohaus Brucker",
      tag: "Unternehmen · Short-Form",
      sub: "Short-Form-Content in Serie",
      text: "Short-Form-Content für den Toyota-Händler Autohaus Brucker in Pfullendorf. Für den Dreh bin ich aus Köln angereist, mit klarer Vorab-Planung, Skripten und Live-Regiemonitor vor Ort.",
      href: "/projekte/autohaus-brucker",
      videoSrc: "",
      imageSrc: "/assets/fotos/w32-projekt-autohaus-brucker-dreh.webp",
      imageAlt: "Dreh mit Gimbal vor Autohaus Brucker",
      imagePosition: "center 35%",
      categories: "batch",
    },
    {
      title: "Advanced Aviation Training",
      tag: "Bildung & Flugschule",
      sub: "Imagefilm, Hero-Video & Fotografie",
      text: "Für die Flugschule am Flugplatz Bonn-Hangelar habe ich in drei Drehtagen ein komplettes visuelles Konzept umgesetzt: Imagefilm, Hero-Video und sämtliche Website-Fotos inklusive Air-to-Air-Aufnahmen.",
      href: "/projekte/aat-flugschule",
      videoSrc: "",
      imageSrc: "/assets/projects/aat-flugschule/dsc00526.webp",
      imageAlt: "Kleinflugzeug der AAT Flugschule im Sinkflug über Feldern bei Bonn-Hangelar",
      imagePosition: "",
      categories: "imagefilm",
    },
    {
      title: "Berufskolleg Imagefilm",
      tag: "Berufskolleg",
      sub: "8 Imagefilme an einem Drehtag",
      text: "Für das Berufskolleg Bleibergquelle sind an einem einzigen Drehtag acht Imagefilme entstanden, je einer pro Bildungsgang.",
      href: "/projekte/schule",
      videoSrc: "/assets/portfolio/portfolio-2.mp4",
      imageSrc: "/assets/fotos/w05-bildung-berufskolleg.webp",
      imageAlt: "Imagefilm-Dreh am Berufskolleg Bleibergquelle",
      imagePosition: "",
      categories: "imagefilm",
    },
    {
      title: "MAYA Akademie",
      tag: "Akademie",
      sub: "Schulungsvideos & Social Media Content",
      text: "Für die Kosmetik-Akademie MAYA House of Beauty in Köln produziere ich regelmäßig Schulungs- und Akademievideos sowie Content für Social Media, mit mehreren Drehs pro Jahr.",
      href: "/projekte/maya-akademie",
      videoSrc: "/assets/portfolio/loops/maya-akademie-loop.mp4",
      imageSrc: "/assets/portfolio/loops/maya-akademie-poster.webp",
      imageAlt: "Ausschnitt aus den Schulungsvideos der MAYA Akademie",
      imagePosition: "",
      categories: "imagefilm batch",
    },
  ],
  moreLabel: "Projekt ansehen",
  showAllLabel: "Alle Projekte anzeigen",
  ctaLabel: "Kostenfreies Erstgespräch vereinbaren",
  ctaHref: "#kontakt",
  allLabel: "Alle Projekte ansehen",
  allHref: "/projekte",
};

export const PORTFOLIO_SCHEMA = group(100, "Ausgewählte Projekte", {
  eyebrow: text(10, "Über-Zeile"),
  title: text(20, "Überschrift"),
  lead: longtext(30, "Info-Text", { description: "Erscheint als Tooltip am i-Symbol neben der Überschrift. Leer lassen blendet das Symbol aus." }),
  cards: repeater(40, "Projekte", "title", {
    title: text(10, "Titel"),
    tag: text(20, "Etikett auf dem Bild"),
    sub: text(30, "Unterzeile (rot)"),
    text: longtext(40, "Text"),
    href: text(50, "Link zur Projektseite", { description: "Z. B. /projekte/schule." }),
    videoSrc: video(60, "Vorschau-Loop", { description: "Kurzer stummer Clip. Leer lassen, um nur das Foto zu zeigen." }),
    imageSrc: image(70, "Foto bzw. Standbild des Loops"),
    imageAlt: text(80, "Bildbeschreibung", { advanced: true }),
    imagePosition: text(90, "Bildausschnitt", { description: "CSS object-position, z. B. center 35%.", advanced: true }),
    categories: text(100, "Kategorien für die Schnellauswahl", { description: "batch, event, podcast, imagefilm; durch Leerzeichen getrennt.", advanced: true }),
  }),
  moreLabel: text(50, "Beschriftung „Projekt ansehen“"),
  showAllLabel: text(60, "Beschriftung „Alle Projekte anzeigen“", { description: "Erscheint, wenn oben eine Auswahl getroffen wurde.", advanced: true }),
  ctaLabel: text(70, "Button, Beschriftung"),
  ctaHref: text(80, "Button, Ziel", { advanced: true }),
  allLabel: text(90, "Zweiter Button, Beschriftung"),
  allHref: text(100, "Zweiter Button, Ziel", { advanced: true }),
});
