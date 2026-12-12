// Startseite, Kennzahlen-Band (Entwurf: sections/kennzahlen.html).

import { group, image, longtext, repeater, text } from "../schemas/fields";

/** Eine Kennzahl: `before` + rote Zahl + `after`, z. B. „seit“ · „2024“ · „“. */
export type Kennzahl = { before: string; value: string; after: string };

export type KennzahlenContent = {
  items: Kennzahl[];
  text: string;
  imageSrc: string;
  imageAlt: string;
};

export const KENNZAHLEN_DEFAULTS: KennzahlenContent = {
  items: [
    { before: "", value: "300+", after: "Projekte" },
    { before: "", value: "80+", after: "Kunden" },
    { before: "seit", value: "2024", after: "" },
  ],
  // Im Entwurf stand hier fast wörtlich die Einleitung von „Ausgewählte Projekte“; leer = ausgeblendet.
  text: "",
  imageSrc: "/assets/fotos/w33-projekt-autohaus-brucker-interview.webp",
  imageAlt: "Interview-Dreh mit Kamera und Live-Regiemonitor bei Autohaus Brucker",
};

export const KENNZAHLEN_SCHEMA = group(110, "Kennzahlen", {
  items: repeater(10, "Kennzahlen", "value", {
    before: text(10, "Text davor"),
    value: text(20, "Zahl (rot)"),
    after: text(30, "Text danach"),
  }),
  text: longtext(20, "Unterzeile", { description: "Leer lassen, um sie auszublenden." }),
  imageSrc: image(30, "Hintergrundfoto"),
  imageAlt: text(40, "Bildbeschreibung", { advanced: true }),
});
