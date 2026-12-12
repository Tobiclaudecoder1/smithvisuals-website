// Startseite, Abschnitt „Mein Ablauf“ (#ablauf).
import { group, image, longtext, repeater, text } from "../schemas/fields";

export type AblaufStep = { title: string; text: string };
export type AblaufContent = {
  eyebrow: string;
  title: string;
  lead: string;
  steps: AblaufStep[];
  imageSrc: string;
  imageAlt: string;
};

export const ABLAUF_DEFAULTS: AblaufContent = {
  eyebrow: "Zusammenarbeit",
  title: "Mein Ablauf",
  lead: "Von der ersten Idee bis zum fertigen Video: klar strukturiert, effizient und mit einem festen Ansprechpartner.",
  steps: [
    { title: "Erstgespräch", text: "Wir klären Ihre Ziele, Zielgruppe und Ideen in einem kurzen, unverbindlichen Gespräch." },
    { title: "Konzept, Skript und Drehplan", text: "Sie bringen Ihr Wissen ein, ich entwickle daraus Konzept, fertige Skripte und einen klaren Drehplan." },
    { title: "Dreh mit Live-Regiemonitor", text: "Entspannter Dreh vor Ort. Über den eigenen Regiemonitor sehen Sie live mit, was entsteht." },
    { title: "Schnitt und Sounddesign", text: "Präziser Schnitt, Farbkorrektur in DaVinci Resolve, passendes Sounddesign und Untertitel." },
    { title: "Feedback", text: "Gemeinsame Abstimmung und Feinschliff in den vereinbarten Korrekturschleifen." },
    { title: "Übergabe, auf Wunsch inklusive Posting", text: "Fertige Videos für alle Kanäle, auf Wunsch inklusive Captions, Hashtags und Posting." },
  ],
  imageSrc: "/assets/fotos/w27-mein-ablauf-regiemonitor.webp",
  imageAlt: "Kunde prüft die Aufnahme live am Regiemonitor",
};

export const ABLAUF_SCHEMA = group(150, "Mein Ablauf", {
  eyebrow: text(10, "Über-Zeile"),
  title: text(20, "Überschrift"),
  lead: longtext(30, "Info-Text", { description: "Erscheint als Tooltip am i-Symbol neben der Überschrift. Leer lassen blendet das Symbol aus." }),
  steps: repeater(40, "Schritte", "title", {
    title: text(10, "Schritt"),
    text: longtext(20, "Beschreibung"),
  }, { description: "Reihenfolge = Ablauf. Es werden keine Nummern angezeigt." }),
  imageSrc: image(50, "Foto"),
  imageAlt: text(60, "Bildbeschreibung", { advanced: true }),
});
