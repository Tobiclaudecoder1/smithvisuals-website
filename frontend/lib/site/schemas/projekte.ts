import type { PageSchema } from "./types";
import type { BuilderPropsSchema } from "@/lib/page-builder/types";
import { PORTFOLIO_SCHEMA } from "../home/portfolio";
import { group, image, longtext, repeater, select, text, textList, video } from "./fields";

// Projektseiten (/projekte/<slug>). Ein Block hat einen Typ; welche Felder er
// liest, steht in der Beschreibung des Felds. Felder, die ein Typ nicht liest,
// bleiben leer.

const media: BuilderPropsSchema = {
  title: text(10, "Titel", { description: "Galerie: fett unter dem Bild bzw. Film." }),
  desc: text(20, "Beschreibung", { description: "Galerie: Zeile unter dem Titel." }),
  caption: longtext(30, "Bildunterschrift", { description: "Fotokarten und großer Loop." }),
  image: image(40, "Foto", { description: "Leer lassen bei Filmen." }),
  video: video(50, "Video", { description: "Galerie: startet per Klick mit Ton. Raster und großer Loop: läuft stumm." }),
  poster: image(60, "Standbild zum Video"),
  duration: text(70, "Label auf dem Film", { description: "Z. B. „1:13 Min.“, steht unten links auf dem Standbild." }),
  alt: text(80, "Bildbeschreibung", { advanced: true }),
  playLabel: text(90, "Play-Knopf für Screenreader", { description: "Z. B. „Imagefilm abspielen“.", advanced: true }),
  position: text(100, "Bildausschnitt", { description: "CSS object-position, z. B. „center 40%“.", advanced: true }),
};

const block: BuilderPropsSchema = {
  type: select(
    10,
    "Art des Blocks",
    [
      { value: "film", label: "Film mit Text" },
      { value: "steps", label: "Ablauf in Karten" },
      { value: "gallery", label: "Galerie mit Beschriftung" },
      { value: "photos", label: "Zwei Fotokarten" },
      { value: "grid", label: "Raster (stumme Loops oder Fotos)" },
      { value: "feature", label: "Großer Loop mit Bildunterschrift" },
      { value: "quote", label: "Zitat" },
      { value: "credit", label: "Hinweiszeile" },
    ],
  ),
  eyebrow: text(20, "Über-Zeile", { description: "Film, Ablauf, Galerie." }),
  heading: text(30, "Überschrift", { description: "Film, Ablauf, Galerie." }),
  text: longtext(40, "Text", {
    description: "Film: Fließtext. Hinweiszeile: Text, Links als [Beschriftung](/ziel).",
  }),
  list: textList(50, "Stichpunkte", { description: "Film: Liste mit roten Punkten." }),
  meta: text(60, "Hinweis unter dem Text", { description: "Film: kleine Zeile, z. B. „Zum Abspielen klicken“." }),
  layout: select(
    70,
    "Format des Films",
    [
      { value: "wide", label: "Querformat" },
      { value: "portrait", label: "Hochformat" },
    ],
    { description: "Nur Film." },
  ),
  video: video(80, "Film", { description: "Nur Film. Startet per Klick mit Ton." }),
  poster: image(90, "Standbild zum Film", { description: "Nur Film." }),
  duration: text(100, "Label auf dem Film", { description: "Nur Film, z. B. „Imagefilm · 1:13 Min.“." }),
  playLabel: text(110, "Play-Knopf für Screenreader", { description: "Nur Film.", advanced: true }),
  steps: repeater(120, "Schritte", "title", {
    title: text(10, "Schritt"),
    text: longtext(20, "Beschreibung"),
  }, { description: "Nur Ablauf. Die Reihenfolge ergibt sich aus der Liste." }),
  variant: select(
    130,
    "Art der Galerie",
    [
      { value: "photos", label: "Fotos" },
      { value: "films", label: "Filme im Querformat" },
      { value: "reels", label: "Filme im Hochformat" },
    ],
    { description: "Nur Galerie." },
  ),
  groups: repeater(140, "Galerie-Gruppen", "label", {
    label: text(10, "Zwischenüberschrift", { description: "Leer lassen, wenn es nur eine Gruppe gibt." }),
    items: repeater(20, "Einträge", "title", media),
  }, { description: "Nur Galerie." }),
  items: repeater(150, "Medien", "caption", media, { description: "Fotokarten, Raster und großer Loop." }),
  quote: longtext(160, "Zitat", { description: "Nur Zitat." }),
  author: text(170, "Von", { description: "Nur Zitat." }),
};

export const PROJEKTE_SCHEMA: PageSchema = {
  uebersicht: {
    ...PORTFOLIO_SCHEMA,
    order: 5,
    label: "Übersichtsseite /projekte",
    description: "Die Karten auf /projekte. Die Projektseiten selbst stehen darunter.",
  },
  projects: repeater(10, "Projektseiten", "title", {
    slug: text(10, "Adresse", { description: "Die Seite liegt unter /projekte/<Adresse>.", advanced: true }),
    title: text(20, "Titel"),
    lead: longtext(30, "Einleitung"),
    facts: repeater(40, "Eckdaten", "label", {
      label: text(10, "Bezeichnung", { description: "Z. B. Kunde, Umfang, Drehzeit." }),
      value: text(20, "Wert"),
    }),
    blocks: repeater(50, "Blöcke", "heading", block, { description: "Inhalt der Seite, von oben nach unten." }),
    cta: group(60, "Aufruf am Seitenende", {
      title: text(10, "Überschrift", { description: "Leer lassen, um den Block auszublenden." }),
      text: longtext(20, "Text"),
      label: text(30, "Beschriftung Button"),
      href: text(40, "Ziel Button", { description: "Z. B. /kontakt?anfrage=Event.", advanced: true }),
    }),
    metaTitle: text(70, "Titel für Suchmaschinen", { description: "Leer = Titel der Seite.", advanced: true }),
    metaDescription: longtext(80, "Beschreibung für Suchmaschinen", { description: "Leer = Einleitung.", advanced: true }),
  }),
};
