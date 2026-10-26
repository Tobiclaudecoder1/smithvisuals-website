// ---------------------------------------------------------------------------
// Leistungen & Pakete — Code-Default der Seite „leistungen".
// Editierbar unter /admin/seiten/leistungen, Schema: lib/site/schemas/leistungen.ts.
// ---------------------------------------------------------------------------

export type Discipline = {
  anchor: string;
  number: string;
  title: string;
  lead: string;
  bullets: string[];
  mediaKind: "video" | "image";
  mediaSrc: string;
  posterSrc: string;
};

export type Package = {
  name: string;
  claim: string;
  highlighted: boolean;
  features: string[];
  photoAddon: string;
};

export type LeistungenContent = {
  hero: { eyebrow: string; title: string; lead: string };
  disciplines: Discipline[];
  packages: { eyebrow: string; title: string; lead: string; ctaLabel: string; items: Package[]; note: string };
  why: { eyebrow: string; title: string; items: { title: string; text: string }[] };
  gear: { eyebrow: string; title: string; items: string[] };
  cta: { title: string; lead: string; label: string; href: string };
};

const M = "/media/projekte";

export const LEISTUNGEN_DEFAULTS: LeistungenContent = {
  hero: {
    eyebrow: "Leistungen",
    title: "Content, der für jede Plattform sitzt.",
    lead: "Ob Commercial, Imagefilm oder Produktfotografie: du bekommst schnittfertige Videos und druckreife Bilder, pünktlich zum vereinbarten Termin.",
  },
  disciplines: [
    {
      anchor: "social-media",
      number: "01",
      title: "Social Media Content",
      lead: "TikToks, Reels und Karussells, die hängen bleiben. Strategisch fundierter Content, der organische Reichweite aufbaut und deine Marke im Feed wiedererkennbar macht.",
      bullets: ["Short-Form-Videos 9:16", "Hooks, Skript & Shotlist", "Untertitel & Motion Graphics", "Posting-Strategie auf Wunsch"],
      mediaKind: "video",
      mediaSrc: `${M}/noroo/tracksuit-gruen-preview.mp4`,
      posterSrc: `${M}/noroo/tracksuit-gruen.webp`,
    },
    {
      anchor: "videografie",
      number: "02",
      title: "Videografie",
      lead: "Cineastische Imagefilme, High-End-Testimonials, Aftermovies und Drohnenaufnahmen, die Emotionen wecken und Vertrauen schaffen. Ideal für Schulen, Akademien und Unternehmen, die neue Talente gewinnen wollen.",
      bullets: ["Imagefilme & Recruiting-Videos", "Interviews & Testimonials", "Event-Aftermovies", "Drohnen- & Air-to-Air-Aufnahmen"],
      mediaKind: "video",
      mediaSrc: `${M}/events/live-music-preview.mp4`,
      posterSrc: `${M}/events/live-music.webp`,
    },
    {
      anchor: "fotografie",
      number: "03",
      title: "Foto-Shootings",
      lead: "Produkt-, Lifestyle- und Corporate-Shootings, druckreif geliefert und abgestimmt auf Web, Print und Social. Auf Wunsch direkt beim selben Drehtermin.",
      bullets: ["Produktfotografie", "Team- & Business-Portraits", "Location & Architektur", "Retusche & Farbabgleich"],
      mediaKind: "image",
      mediaSrc: `${M}/aat-flugschule/dsc00503.webp`,
      posterSrc: "",
    },
  ],
  packages: {
    eyebrow: "Content-Pakete",
    title: "Drei Wege zu deinem Content",
    lead: "Jedes Paket wird individuell auf Kunde und Branche zugeschnitten. Die Pakete geben den Rahmen vor, das Angebot machen wir gemeinsam.",
    ctaLabel: "Anfragen",
    items: [
      {
        name: "Basic",
        claim: "Einstieg in professionellen Content",
        highlighted: false,
        features: [
          "Single-Kamera-Setup (Sony A7V)",
          "1 Drehtermin, halber Tag vor Ort",
          "3–5 Short-Form-Videos, geschnitten und postfertig",
          "Sauberer Schnitt, Farbkorrektur, Untertitel",
          "1 Korrekturschleife",
          "Optimiert für 2 Plattformen nach Wahl",
          "Lieferzeit ca. 1 Woche",
        ],
        photoAddon: "Foto-Add-on: professionelle Fotografie beim selben Drehtermin.",
      },
      {
        name: "Pro",
        claim: "Mehr Perspektiven, mehr Wirkung",
        highlighted: true,
        features: [
          "Dual-Kamera-Setup: zwei Perspektiven, kein verpasster Moment",
          "1–2 Drehtermine, ganzer Tag",
          "6–10 Short-Form-Videos plus 1 längerer Schnitt",
          "Motion Graphics, Sounddesign, Untertitel",
          "2 Korrekturschleifen",
          "Optimiert für alle wichtigen Plattformen",
          "Content-Beratung inklusive",
          "Lieferzeit ca. 1–2 Wochen",
        ],
        photoAddon: "Foto-Add-on: professionelle Fotografie beim selben Drehtermin.",
      },
      {
        name: "Premium",
        claim: "Die volle Produktion",
        highlighted: false,
        features: [
          "Dual-Kamera-Setup plus Drohne",
          "Mehrtägiger Dreh oder monatliches Content-Abo",
          "10+ Short-Form-Videos plus 1–2 Long-Form-Videos",
          "Konzept & Skript, Motion Graphics, Sounddesign",
          "Bis zu 3 Korrekturschleifen",
          "Lieferung für alle Plattformen inkl. Posting-Strategie",
          "Priorisierte Lieferzeit, Express möglich",
          "Feste Ansprechperson",
        ],
        photoAddon: "Professionelles Foto-Paket bereits inklusive.",
      },
    ],
    note: "Alle Preise auf Anfrage. Im kostenlosen Erstgespräch klären wir, welches Paket zu deinem Ziel passt.",
  },
  why: {
    eyebrow: "Warum Smith Visuals",
    title: "Kino-Qualität ohne Agentur-Overhead",
    items: [
      { title: "Kino-taugliches Equipment", text: "Sony A7V & ZV-E1, GM-Objektive, DJI-Gimbal und Drohne." },
      { title: "Farbgenaue Postproduktion", text: "Schnitt und Color Grading in DaVinci Resolve, Sounddesign inklusive." },
      { title: "Branchenübergreifend", text: "Von Fahrschulen und Berufskollegs bis zu Premium-Marken und Juwelieren." },
      { title: "Ein fester Ansprechpartner", text: "Von Konzept bis Delivery: eine Person, die dein Projekt kennt." },
      { title: "Für jede Plattform", text: "YouTube, TikTok, Instagram, LinkedIn: jedes Format richtig ausgespielt." },
      { title: "Planbar und pünktlich", text: "Feste Korrekturschleifen und klare Lieferzeiten statt offener Enden." },
    ],
  },
  gear: {
    eyebrow: "Setup",
    title: "Womit gedreht wird",
    items: ["Sony A7V", "Sony ZV-E1", "Sony G-Master-Objektive", "DJI Gimbal", "DJI Drohne", "DaVinci Resolve"],
  },
  cta: {
    title: "Welches Paket passt zu dir?",
    lead: "Schreib mir kurz, worum es geht. Ich melde mich schnellstmöglich mit einem Vorschlag zurück.",
    label: "Erstgespräch anfragen",
    href: "/kontakt",
  },
};
