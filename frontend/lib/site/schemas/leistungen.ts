import type { PageSchema } from "./types";
import { bool, ctaGroup, group, image, longtext, repeater, select, text, textList, video } from "./fields";

export const LEISTUNGEN_SCHEMA: PageSchema = {
  hero: group(10, "Kopfbereich", {
    eyebrow: text(10, "Über-Zeile"),
    title: text(20, "Überschrift"),
    lead: longtext(30, "Einleitung"),
  }),
  disciplines: repeater(20, "Disziplinen", "title", {
    number: text(10, "Nummer"),
    title: text(20, "Titel"),
    lead: longtext(30, "Beschreibung"),
    bullets: textList(40, "Stichpunkte"),
    mediaKind: select(50, "Medienart", [
      { value: "video", label: "Video-Loop" },
      { value: "image", label: "Bild" },
    ]),
    mediaSrc: video(60, "Medium", { description: "Video-Loop oder Bild neben dem Text." }),
    posterSrc: image(70, "Standbild (Video)", { advanced: true }),
    anchor: text(80, "Sprungmarke", { description: "Ziel für Links wie /leistungen#videografie.", advanced: true }),
  }),
  packages: group(30, "Pakete", {
    eyebrow: text(10, "Über-Zeile"),
    title: text(20, "Überschrift"),
    lead: longtext(30, "Text"),
    ctaLabel: text(40, "Beschriftung Button"),
    items: repeater(50, "Pakete", "name", {
      name: text(10, "Name"),
      claim: text(20, "Untertitel"),
      highlighted: bool(30, "Hervorheben", { description: "Rot umrandet, als Empfehlung." }),
      features: textList(40, "Leistungen"),
      photoAddon: text(50, "Hinweis Foto"),
    }),
    note: longtext(60, "Hinweis unter den Paketen"),
  }),
  why: group(40, "Warum Smith Visuals", {
    eyebrow: text(10, "Über-Zeile"),
    title: text(20, "Überschrift"),
    items: repeater(30, "Argumente", "title", {
      title: text(10, "Titel"),
      text: longtext(20, "Text"),
    }),
  }),
  gear: group(50, "Equipment", {
    eyebrow: text(10, "Über-Zeile"),
    title: text(20, "Überschrift"),
    items: textList(30, "Equipment"),
  }),
  cta: ctaGroup(60),
};
