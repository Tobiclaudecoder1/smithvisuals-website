// ---------------------------------------------------------------------------
// Leistungen & Pakete — Code-Default der Seite „leistungen".
// Editierbar unter /admin/seiten/leistungen, Schema: lib/site/schemas/leistungen.ts.
// ---------------------------------------------------------------------------

export type Discipline = {
  anchor: string;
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
  hero: { title: string; lead: string };
  disciplines: Discipline[];
  packages: { title: string; lead: string; ctaLabel: string; items: Package[]; note: string };
  why: { title: string; items: { title: string; text: string }[] };
  gear: { title: string; items: string[] };
  cta: { title: string; lead: string; label: string; href: string };
};

const M = "/media/projekte";

export const LEISTUNGEN_DEFAULTS: LeistungenContent = {
  hero: {
    title: "Content, der für jede Plattform sitzt.",
    lead: "Ob Commercial, Imagefilm oder Produktfotografie: du bekommst schnittfertige Videos und druckreife Bilder, pünktlich zum vereinbarten Termin.",
  },
  disciplines: [
    {
      anchor: "social-media",
      title: "Social Media Content",
      lead: "TikToks, Reels und Karussells, die hängen bleiben. Strategisch fundierter Content, der organische Reichweite aufbaut.",
      bullets: ["Hooks, Skript & Shotlist", "Untertitel & Motion Graphics", "Posting-Strategie auf Wunsch"],
      mediaKind: "video",
      mediaSrc: `${M}/noroo/tracksuit-gruen-preview.mp4`,
      posterSrc: `${M}/noroo/tracksuit-gruen.webp`,
    },
    {
      anchor: "videografie",
      title: "Videografie",
      lead: "Cineastische Imagefilme, High-End-Testimonials und Drohnenaufnahmen, die Emotionen wecken und Vertrauen schaffen.",
      bullets: ["Recruiting-Videos für Schulen & Akademien", "Event-Aftermovies", "Air-to-Air-Aufnahmen"],
      mediaKind: "video",
      mediaSrc: `${M}/events/live-music-preview.mp4`,
      posterSrc: `${M}/events/live-music.webp`,
    },
    {
      anchor: "fotografie",
      title: "Foto-Shootings",
      lead: "Produkt-, Lifestyle- und Corporate-Shootings, abgestimmt auf Web, Print und Social. Auf Wunsch beim selben Drehtermin.",
      bullets: ["Team- & Business-Portraits", "Retusche & Farbabgleich"],
      mediaKind: "image",
      mediaSrc: `${M}/aat-flugschule/dsc00503.webp`,
      posterSrc: "",
    },
  ],
  packages: {
    title: "Content-Pakete",
    lead: "Jedes Paket schneide ich auf dich und deine Branche zu.",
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
        photoAddon: "Foto-Add-on: Fotos beim selben Drehtermin, kein zusätzlicher Termin nötig.",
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
        photoAddon: "Foto-Add-on: Fotos beim selben Drehtermin, kein zusätzlicher Termin nötig.",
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
        photoAddon: "Foto-Paket bereits inklusive.",
      },
    ],
    note: "Alle Preise auf Anfrage.",
  },
  why: {
    title: "Warum Smith Visuals",
    items: [
      { title: "Farbgenaue Postproduktion", text: "Schnitt und Color Grading in DaVinci Resolve, Sounddesign inklusive." },
      { title: "Branchenübergreifend", text: "Von Fahrschulen und Berufskollegs bis zu Premium-Marken und Juwelieren." },
      { title: "Ein fester Ansprechpartner", text: "Von Konzept bis Delivery sprichst du mit mir, nicht mit einer Agentur." },
    ],
  },
  gear: {
    title: "Womit ich drehe",
    items: ["Sony A7V", "Sony ZV-E1", "Sony G-Master-Objektive", "DJI Gimbal", "DJI Drohne", "DaVinci Resolve"],
  },
  cta: {
    title: "Welches Paket passt zu dir?",
    lead: "Schreib mir kurz, worum es geht. Ich melde mich mit einem Vorschlag.",
    label: "Erstgespräch anfragen",
    href: "/kontakt",
  },
};
