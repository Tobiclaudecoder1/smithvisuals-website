import type { PageSchema } from "./types";
import { bool, ctaGroup, group, image, longtext, repeater, select, text, textList, video } from "./fields";

export const PORTFOLIO_SCHEMA: PageSchema = {
  hero: group(10, "Kopfbereich", {
    title: text(20, "Überschrift"),
    lead: longtext(30, "Einleitung"),
  }),
  projects: repeater(20, "Projekte", "title", {
    title: text(10, "Projektname"),
    slug: text(20, "Adresse (Slug)", {
      description: "Teil der URL: /portfolio/<slug>. Nur Kleinbuchstaben, Ziffern und Bindestriche.",
    }),
    client: text(30, "Kunde"),
    category: text(40, "Kategorie", { description: "z. B. Reels · Modemarke" }),
    discipline: select(50, "Disziplin", [
      { value: "video", label: "Video" },
      { value: "foto", label: "Foto" },
    ], { description: "Filter auf der Portfolio-Seite." }),
    year: text(60, "Jahr"),
    tagline: text(70, "Claim", { description: "Ein Satz, erscheint groß auf der Projektseite. Leer lassen, wenn die Beschreibung reicht." }),
    summary: longtext(80, "Beschreibung"),
    services: textList(90, "Leistungen im Projekt"),
    featured: bool(100, "Auf der Startseite", { description: "Zeigt das Projekt unter „Ausgewählte Arbeiten“." }),
    cover: image(110, "Titelbild"),
    coverPreview: video(120, "Vorschau-Loop", { description: "Kurzer stummer Clip, läuft beim Überfahren der Kachel.", advanced: true }),
    instagramHandle: text(130, "Instagram-Name", { advanced: true }),
    instagramHref: text(140, "Instagram-Link", { advanced: true }),
    websiteHref: text(150, "Website des Kunden", { advanced: true }),
    media: repeater(160, "Medien", "title", {
      kind: select(10, "Art", [
        { value: "video", label: "Video" },
        { value: "image", label: "Bild" },
      ]),
      src: video(20, "Datei", { description: "Video oder Bild." }),
      format: select(30, "Format", [
        { value: "vertical", label: "Hochformat (Reel)" },
        { value: "landscape", label: "Querformat" },
      ]),
      title: text(40, "Titel"),
      alt: text(50, "Bildbeschreibung", { advanced: true }),
      poster: image(60, "Standbild (Video)", { advanced: true }),
      preview: video(70, "Vorschau-Loop (Video)", { advanced: true }),
    }),
  }),
  cta: ctaGroup(30),
};
