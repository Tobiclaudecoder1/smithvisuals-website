import type { PageSchema } from "./types";
import { ctaGroup, group, image, imageList, longtext, repeater, text, textList } from "./fields";

export const UEBER_MICH_SCHEMA: PageSchema = {
  hero: group(10, "Kopfbereich", {
    titleLine1: text(20, "Headline, Zeile 1"),
    titleLine2: text(30, "Headline, Zeile 2", { description: "Erscheint in Rot." }),
    signature: text(40, "Name", { description: "Steht wie eine Signatur unter der Headline." }),
    lead: longtext(50, "Einleitung"),
    imageSrc: image(60, "Bild"),
    imageAlt: text(70, "Bildbeschreibung", { advanced: true }),
  }),
  story: group(20, "Story", {
    title: text(20, "Überschrift"),
    paragraphs: textList(30, "Absätze", { description: "Der erste Absatz steht groß, die weiteren darunter." }),
  }),
  values: group(30, "Arbeitsweise", {
    title: text(20, "Überschrift"),
    items: repeater(30, "Punkte", "title", {
      title: text(10, "Titel"),
      text: longtext(20, "Text"),
    }),
  }),
  herzensprojekt: group(40, "Herzensprojekt (YouTube)", {
    title: text(20, "Überschrift"),
    text: longtext(30, "Text"),
    youtubeId: text(40, "YouTube-ID", {
      description: "Der Teil nach „v=“ in der YouTube-Adresse. Leer lassen blendet den Block aus.",
    }),
    posterSrc: image(50, "Vorschaubild", { description: "Wird statt des YouTube-Bildes gezeigt, bis jemand abspielt." }),
  }),
  set: group(50, "Am Set (Galerie)", {
    title: text(20, "Überschrift"),
    lead: longtext(30, "Text", { description: "Optional." }),
    images: imageList(40, "Bilder"),
    instagramLabel: text(50, "Beschriftung Instagram-Link"),
  }),
  cta: ctaGroup(60),
};
