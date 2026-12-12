// Startseite, Abschnitt „So arbeite ich“ (Entwurf: sections/usp.html).

import { bool, group, image, longtext, repeater, text } from "../schemas/fields";

export type UspCard = {
  title: string;
  text: string;
  imageSrc: string;
  imageAlt: string;
  /** CSS object-position des Fotos, z. B. „center 38%“. */
  imagePosition: string;
  /** Rot umrandet (im Entwurf die mittlere Karte). */
  highlight: boolean;
};

export type UspContent = {
  eyebrow: string;
  title: string;
  cards: UspCard[];
  quote: string;
  quoteAuthor: string;
  techLabel: string;
  techText: string;
};

export const USP_DEFAULTS: UspContent = {
  eyebrow: "So arbeite ich",
  title: "Professionell. Planbar. Entspannt.",
  cards: [
    {
      title: "Klare Planung, klares Skript",
      text: "Vor dem Dreh erhalten Sie Konzept, fertige Skripte und einen Drehplan. Jeder weiß, was wann gedreht wird. Der Drehtag läuft nach Plan, und am Ende stehen Ergebnisse.",
      imageSrc: "/assets/fotos/w28-usp-klare-planung-skript.webp",
      imageAlt: "Drehbesprechung mit Skript vor dem Autohaus",
      imagePosition: "center center",
      highlight: false,
    },
    {
      title: "Live-Regiemonitor",
      text: "Sie halten Ihren eigenen Monitor in der Hand und sehen jede Einstellung live, aus bis zu 400 Metern Entfernung. So entscheiden Sie direkt am Set mit, statt Wochen später Korrekturen zu schicken.",
      imageSrc: "/assets/fotos/w26-usp-live-regiemonitor-kunde.webp",
      imageAlt: "Kunde verfolgt den Dreh live auf dem eigenen Regiemonitor",
      imagePosition: "center 38%",
      highlight: true,
    },
    {
      title: "Kamerascheu? Nach zehn Minuten locker.",
      text: "Ich bringe jedes Team entspannt vor die Kamera. Dazu ein fester Ansprechpartner, gute Stimmung am Set und pünktliche Lieferung.",
      imageSrc: "/assets/fotos/w29-usp-unkompliziert.webp",
      imageAlt: "Tobiasz Smith und Moderator gut gelaunt am Set",
      imagePosition: "center 22%",
      highlight: false,
    },
  ],
  // Das Carlution-Zitat steht bereits bei den Kundenstimmen; hier leer = ausgeblendet.
  quote: "",
  quoteAuthor: "",
  techLabel: "Equipment von",
  techText: "Sony, DJI, RØDE und Hollyland. Schnitt und Farbkorrektur in DaVinci Resolve.",
};

export const USP_SCHEMA = group(70, "So arbeite ich", {
  eyebrow: text(10, "Über-Zeile"),
  title: text(20, "Überschrift"),
  cards: repeater(30, "Karten", "title", {
    title: text(10, "Titel"),
    text: longtext(20, "Text"),
    imageSrc: image(30, "Foto"),
    imageAlt: text(40, "Bildbeschreibung", { advanced: true }),
    imagePosition: text(50, "Bildausschnitt", { description: "CSS object-position, z. B. center 38%.", advanced: true }),
    highlight: bool(60, "Hervorheben", { description: "Rot umrandet." }),
  }),
  quote: longtext(40, "Zitat unter den Karten", { description: "Leer lassen, um es auszublenden." }),
  quoteAuthor: text(50, "Zitat, Absender"),
  techLabel: text(60, "Equipment, fett gesetzter Anfang"),
  techText: text(70, "Equipment, Text"),
});
