// Startseite, Kopfbereich: Headline links, Showreel rechts, Auswahl „Was brauchen Sie?“.
import { group, image, longtext, repeater, select, text, video } from "../schemas/fields";

export type HeroChoiceIcon = "event" | "batch" | "imagefilm" | "podcast";

export type HeroChoice = {
  title: string;
  text: string;
  /** Sprungziel, z. B. #portfolio. */
  href: string;
  icon: HeroChoiceIcon;
  /** Vorauswahl im Kontaktformular (data-select-inquiry). */
  inquiry: string;
  /** Kategorie, nach der das Projekt-Raster gefiltert wird (data-cat der Karten). */
  focus: string;
  nudgeTitle: string;
  nudgeText: string;
  nudgeButton: string;
};

export type HeroSplitContent = {
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  lead: string;
  ask: string;
  choices: HeroChoice[];
  ctaLabel: string;
  ctaHref: string;
  videoSrc: string;
  videoSmallSrc: string;
  posterSrc: string;
  videoLabel: string;
};

export const HERO_SPLIT_DEFAULTS: HeroSplitContent = {
  eyebrow: "Köln · Bonn · deutschlandweit",
  titleLine1: "Videoproduktion",
  titleLine2: "für Unternehmen.",
  lead: "Von der Idee bis zum fertigen Video, aus einer Hand. Für Social Media, Website, Recruiting und Events.",
  ask: "Was brauchen Sie?",
  choices: [
    {
      title: "Event & Aftermovie",
      text: "Firmenevents, Konferenzen, Messen",
      href: "#portfolio",
      icon: "event",
      inquiry: "Event",
      focus: "event",
      nudgeTitle: "Sie planen ein Event?",
      nudgeText: "Ich halte Ihr Event so fest, dass es noch Wochen später wirkt: Aftermovie, Interviews und Clips für Social Media.",
      nudgeButton: "Event-Projekt starten",
    },
    {
      title: "Batch-Produktion",
      text: "Social-Media-Content in Serie",
      href: "#portfolio",
      icon: "batch",
      inquiry: "Unternehmen",
      focus: "batch",
      nudgeTitle: "Content für Monate, an einem Drehtag?",
      nudgeText: "Wir planen Ihre Videos vorab und drehen sie in Serie. Sie bekommen fertigen Content für Ihre Kanäle.",
      nudgeButton: "Batch-Projekt starten",
    },
    {
      title: "Imagefilm",
      text: "Unternehmen, Recruiting, Schulen",
      href: "#portfolio",
      icon: "imagefilm",
      inquiry: "Imagefilm",
      focus: "imagefilm",
      nudgeTitle: "Ihr Imagefilm, klar geplant.",
      nudgeText: "Vom Konzept bis zum fertigen Film: für Ihre Website, Recruiting und Präsentationen.",
      nudgeButton: "Imagefilm-Projekt starten",
    },
    {
      title: "Podcast & Interviews",
      text: "Aufzeichnung plus Clips",
      href: "#portfolio",
      icon: "podcast",
      inquiry: "Podcast",
      focus: "podcast",
      nudgeTitle: "Podcast oder Interviews geplant?",
      nudgeText: "Aufzeichnung mit mehreren Kameras und sauberem Ton, plus kurze Clips für Social Media.",
      nudgeButton: "Podcast-Projekt starten",
    },
  ],
  ctaLabel: "Kostenfreies Erstgespräch",
  ctaHref: "#kontakt",
  videoSrc: "/assets/portfolio/hero-showreel.mp4",
  videoSmallSrc: "/assets/portfolio/hero-showreel-720.mp4",
  posterSrc: "/assets/portfolio/hero-showreel-poster.webp",
  videoLabel: "Smith Visuals Showreel",
};

const ICON_OPTIONS = [
  { value: "event", label: "Kamera (Event)" },
  { value: "batch", label: "Raster (Serie)" },
  { value: "imagefilm", label: "Play (Film)" },
  { value: "podcast", label: "Mikrofon (Podcast)" },
];

const FOCUS_OPTIONS = [
  { value: "event", label: "Events" },
  { value: "batch", label: "Batch-Produktion" },
  { value: "imagefilm", label: "Imagefilm" },
  { value: "podcast", label: "Podcast" },
];

export const HERO_SPLIT_SCHEMA = group(
  10,
  "Kopfbereich",
  {
    eyebrow: text(10, "Über-Zeile", { description: "Rotes Etikett über der Headline." }),
    titleLine1: text(20, "Headline, Zeile 1"),
    titleLine2: text(30, "Headline, Zeile 2"),
    lead: longtext(40, "Einleitungstext"),
    ask: text(50, "Frage über der Auswahl"),
    choices: repeater(60, "Auswahl-Kacheln", "title", {
      title: text(10, "Titel"),
      text: text(20, "Unterzeile"),
      icon: select(30, "Icon", ICON_OPTIONS),
      href: text(40, "Sprungziel", { description: "Z. B. #portfolio.", advanced: true }),
      focus: select(50, "Projekte filtern nach", FOCUS_OPTIONS, {
        description: "Hebt im Projekt-Raster die passenden Projekte hervor.",
        advanced: true,
      }),
      inquiry: text(60, "Vorauswahl im Kontaktformular", { advanced: true }),
      nudgeTitle: text(70, "Hinweis danach, Überschrift", {
        description: "Kleines Fenster, das nach einigen Sekunden erscheint.",
      }),
      nudgeText: longtext(80, "Hinweis danach, Text"),
      nudgeButton: text(90, "Hinweis danach, Button"),
    }),
    ctaLabel: text(70, "Link unter der Auswahl"),
    ctaHref: text(80, "Link unter der Auswahl, Ziel", { advanced: true }),
    videoSrc: video(90, "Showreel", { description: "Läuft stumm, Ton per Knopf. 16:9." }),
    videoSmallSrc: video(100, "Showreel, kleine Fassung fürs Handy", { advanced: true }),
    posterSrc: image(110, "Standbild", { advanced: true }),
    videoLabel: text(120, "Beschreibung des Videos (Screenreader)", { advanced: true }),
  },
  { description: "Erster Bildschirm mit Showreel." },
);
