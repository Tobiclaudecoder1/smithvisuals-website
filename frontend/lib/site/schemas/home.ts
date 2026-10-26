import type { PageSchema } from "./types";
import { ctaGroup, group, image, longtext, repeater, text, textList, video } from "./fields";

export const HOME_SCHEMA: PageSchema = {
  hero: group(10, "Kopfbereich", {
    eyebrow: text(10, "Über-Zeile", { description: "Kleine Zeile über der Headline." }),
    titleLine1: text(20, "Headline, Zeile 1"),
    titleLine2: text(30, "Headline, Zeile 2", { description: "Erscheint in Rot." }),
    lead: longtext(40, "Einleitungstext"),
    rotatingWords: textList(50, "Wechselnde Begriffe", {
      description: "Laufen unter der Headline durch, z. B. Imagefilme, Reels.",
    }),
    primaryLabel: text(60, "Button 1, Beschriftung"),
    primaryHref: text(70, "Button 1, Ziel", { advanced: true }),
    secondaryLabel: text(80, "Button 2, Beschriftung"),
    secondaryHref: text(90, "Button 2, Ziel", { advanced: true }),
    videoSrc: video(100, "Showreel-Video", { description: "Läuft stumm im Hintergrund, am besten 16:9." }),
    posterSrc: image(110, "Standbild", { description: "Wird gezeigt, bis das Video lädt.", advanced: true }),
  }, { description: "Erster Bildschirm mit Showreel im Hintergrund." }),
  clients: group(20, "Kundenlogos", {
    eyebrow: text(10, "Über-Zeile"),
    items: repeater(20, "Logos", "name", {
      name: text(10, "Name"),
      logo: image(20, "Logo", { description: "Am besten hell auf transparent." }),
      href: text(30, "Website", { advanced: true }),
    }),
  }),
  work: group(30, "Ausgewählte Arbeiten", {
    eyebrow: text(10, "Über-Zeile"),
    title: text(20, "Überschrift"),
    lead: longtext(30, "Text"),
    linkLabel: text(40, "Beschriftung Link zum Portfolio"),
    moreTitle: text(50, "Überschrift „Weitere Arbeiten“", {
      description: "Über den Ordnern mit den Projekten, die nicht auf der Startseite hervorgehoben sind.",
    }),
  }, { description: "Die Projekte selbst kommen aus der Seite „Portfolio“ (Häkchen „Auf der Startseite“)." }),
  intro: group(40, "Vorstellung", {
    eyebrow: text(10, "Über-Zeile"),
    title: text(20, "Überschrift"),
    text: longtext(30, "Text"),
    imageSrc: image(40, "Bild"),
    imageAlt: text(50, "Bildbeschreibung", { advanced: true }),
    stats: repeater(60, "Kennzahlen", "label", {
      value: text(10, "Zahl"),
      label: text(20, "Bezeichnung"),
    }),
  }),
  services: group(50, "Leistungen", {
    eyebrow: text(10, "Über-Zeile"),
    title: text(20, "Überschrift"),
    lead: longtext(30, "Text"),
    items: repeater(40, "Leistungen", "title", {
      title: text(10, "Titel"),
      text: longtext(20, "Beschreibung"),
      posterSrc: image(30, "Standbild"),
      previewSrc: video(40, "Vorschau-Loop", { description: "Kurzer stummer Clip. Leer lassen, um nur das Standbild zu zeigen." }),
      href: text(50, "Link", { advanced: true }),
    }),
  }),
  testimonials: group(60, "Kundenstimmen", {
    eyebrow: text(10, "Über-Zeile"),
    title: text(20, "Überschrift"),
    lead: longtext(30, "Text"),
    items: repeater(40, "Stimmen", "author", {
      quote: longtext(10, "Zitat"),
      author: text(20, "Name / Firma"),
      company: text(30, "Zusatz", { description: "Branche oder Ort." }),
      logo: image(40, "Logo"),
    }),
  }),
  process: group(70, "Ablauf", {
    eyebrow: text(10, "Über-Zeile"),
    title: text(20, "Überschrift"),
    steps: repeater(30, "Schritte", "title", {
      title: text(10, "Schritt"),
      text: longtext(20, "Beschreibung"),
    }),
  }),
  cta: ctaGroup(80, true),
};
