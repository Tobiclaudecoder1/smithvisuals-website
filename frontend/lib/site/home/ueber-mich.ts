// Startseite, Abschnitt „Über mich“ (Entwurf: sections/behind-scenes.html).

import { group, image, longtext, repeater, text, textList } from "../schemas/fields";

export type UeberMichPhoto = { src: string; alt: string };
export type UeberMichStat = { value: string; label: string };

export type UeberMichContent = {
  eyebrow: string;
  name: string;
  subline: string;
  lead: string;
  linkedinLabel: string;
  linkedinText: string;
  paragraphs: string[];
  /** Kürzere Fassung für schmale Bildschirme. Leer = dieselben Absätze wie oben. */
  paragraphsMobile: string[];
  portrait: UeberMichPhoto;
  secondary: UeberMichPhoto;
  secondaryCaption: string;
  photos: UeberMichPhoto[];
  stats: UeberMichStat[];
  trustTitle: string;
  trustItems: string[];
  ctaTitle: string;
  ctaText: string;
  ctaLabel: string;
  ctaHref: string;
};

export const UEBER_MICH_DEFAULTS: UeberMichContent = {
  eyebrow: "Über mich",
  name: "Tobiasz Smith",
  subline: "Creator & Videoproduzent",
  lead: "Ich produziere Video-Content in Serie für Unternehmen, Events und Podcasts.",
  linkedinLabel: "LinkedIn",
  linkedinText: "Tobiasz Smith vernetzen",
  paragraphs: [
    "Ich bin Tobiasz Smith, Videoproduzent aus Rösrath bei Köln. Mit zwölf Jahren habe ich von meinen Eltern meine erste kleine Kamera bekommen und angefangen, aus Leidenschaft zu filmen und zu schneiden. Diese Leidenschaft steckt bis heute in jedem Projekt.",
    "Seit 2022 arbeite ich professionell als Videograf, seit 2024 mit meinem eigenen Unternehmen Smith Visuals. Entstanden sind unter anderem 28 und 40 Kurzvideos in Batch-Produktion für Carlution, acht Imagefilme an einem Drehtag für ein Berufskolleg und Air-to-Air-Aufnahmen für eine Flugschule.",
    "Bevor ich mich ganz auf Video konzentriert habe, habe ich eine Ausbildung zum Gesundheitstrainer und Fitnesskaufmann abgeschlossen. Ich komme aus dem Marketing und denke deshalb über schöne Bilder hinaus in Zielen: Was soll das Video bei Ihren Kunden auslösen? Und ich weiß, wie man Geschäftsführer, Mitarbeiter und Dozenten vor der Kamera entspannt.",
    "Ich finde die Geschichte in jedem Unternehmen, jedem Team und jedem Event. Mit Konzept, fertigen Skripten, Live-Regiemonitor am Set und auf Wunsch kompletter Betreuung bis zum Posting.",
  ],
  paragraphsMobile: [
    "Ich bin Tobiasz Smith, Videoproduzent aus Rösrath bei Köln. Bevor ich mich ganz auf Video konzentriert habe, habe ich eine Ausbildung zum Gesundheitstrainer und Fitnesskaufmann abgeschlossen. Ich komme aus dem Marketing und denke deshalb über schöne Bilder hinaus in Zielen: Was soll das Video bei Ihren Kunden auslösen? Und ich weiß, wie man Geschäftsführer, Mitarbeiter und Dozenten vor der Kamera entspannt. Ich finde die Geschichte in jedem Unternehmen, jedem Team und jedem Event.",
  ],
  portrait: { src: "/assets/fotos/w01-ueber-mich-portrait.webp", alt: "Tobiasz Smith von Smith Visuals beim Dreh" },
  secondary: { src: "/assets/fotos/w07-ueber-mich-cessna-aat.webp", alt: "Tobiasz Smith im Cockpit beim Air-to-Air-Dreh" },
  secondaryCaption: "Air-to-Air-Dreh für Advanced Aviation Training",
  photos: [
    { src: "/assets/fotos/w08-testimonials.webp", alt: "Interview-Dreh mit Kamera und Live-Monitor im Studio" },
    { src: "/assets/fotos/w14-leistungen.webp", alt: "Interview-Set mit Licht und zwei Kameras in einem Wohnraum" },
  ],
  // Projekte/Kunden stehen schon im Kopfbereich und im Kennzahlen-Band; leer = ausgeblendet.
  stats: [],
  trustTitle: "Darauf können Sie sich verlassen",
  trustItems: [
    "Ein fester Ansprechpartner von der Anfrage bis zur Übergabe",
    "Klare Planung, fertige Skripte und Drehplan vor dem Dreh",
    "Live-Regiemonitor: Sie sehen am Set in Echtzeit, was gedreht wird",
    "Effiziente Batch-Produktion: ein Drehtag, Content für Monate",
    "Auf Wunsch Komplett-Betreuung inklusive Posting, Meta Ads optional",
  ],
  ctaTitle: "Lernen wir uns kennen.",
  ctaText: "In einem kostenfreien Erstgespräch klären wir Ihre Ziele und ich zeige Ihnen, wie Ihr Video aussehen kann.",
  ctaLabel: "Kostenfreies Erstgespräch",
  ctaHref: "#kontakt",
};

const photo = (order: number, label: string) =>
  group(order, label, { src: image(10, "Foto"), alt: text(20, "Bildbeschreibung", { advanced: true }) });

export const UEBER_MICH_SCHEMA = group(
  130,
  "Über mich",
  {
    eyebrow: text(10, "Über-Zeile"),
    name: text(20, "Name (Überschrift)"),
    subline: text(30, "Unterzeile (rot)"),
    lead: longtext(40, "Einleitung"),
    linkedinLabel: text(50, "LinkedIn-Button, kleine Zeile", { advanced: true }),
    linkedinText: text(60, "LinkedIn-Button, Text", { description: "Der Link selbst kommt aus den Stammdaten (Seite „Kontakt“)." }),
    paragraphs: textList(70, "Text, Absätze"),
    paragraphsMobile: textList(80, "Text auf dem Handy", { description: "Kürzere Fassung. Leer lassen, um die Absätze oben zu zeigen." }),
    portrait: photo(90, "Hauptfoto"),
    secondary: photo(100, "Zweites Foto"),
    secondaryCaption: text(110, "Zweites Foto, Bildunterschrift"),
    photos: repeater(120, "Weitere Fotos", "alt", { src: image(10, "Foto"), alt: text(20, "Bildbeschreibung") }),
    stats: repeater(130, "Kennzahlen", "label", { value: text(10, "Zahl"), label: text(20, "Bezeichnung") }, {
      description: "Leer lassen, um die Reihe auszublenden.",
    }),
    trustTitle: text(140, "Liste, Überschrift"),
    trustItems: textList(150, "Liste, Punkte"),
    ctaTitle: text(160, "Kasten, Überschrift"),
    ctaText: longtext(170, "Kasten, Text"),
    ctaLabel: text(180, "Kasten, Button"),
    ctaHref: text(190, "Kasten, Button-Ziel", { advanced: true }),
  },
);
