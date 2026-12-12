// Startseite, Abschnitt „Pakete“ (#pakete) samt Paket-Modal.
import { bool, group, longtext, repeater, select, text, textList } from "../schemas/fields";

/** Thema, das die Paket-Buttons im Kontaktformular vorauswählen (Werte der Themen-Kacheln). */
export const INQUIRY_OPTIONS = [
  { value: "Unternehmen", label: "Content in Serie" },
  { value: "Event", label: "Event" },
  { value: "Podcast", label: "Podcast" },
  { value: "Imagefilm", label: "Imagefilm" },
  { value: "Bildungseinrichtung", label: "Bildung" },
  { value: "Sonstiges", label: "Etwas anderes" },
];

export type Paket = {
  anchor: string;
  audience: string;
  title: string;
  tagline: string;
  features: string[];
  ctaLabel: string;
  inquiry: string;
  highlight: boolean;
};

export type PaketeContent = {
  sectionId: string;
  eyebrow: string;
  title: string;
  lead: string;
  items: Paket[];
  includedTitle: string;
  included: string[];
  modalEyebrow: string;
  modalTitle: string;
  modalFooter: string;
};

export const PAKETE_DEFAULTS: PaketeContent = {
  sectionId: "pakete",
  eyebrow: "Transparente Zusammenarbeit",
  title: "Pakete",
  lead: "Wählen Sie den passenden Rahmen. Im kostenfreien Erstgespräch stimmen wir jedes Paket auf Ihre Ziele ab.",
  items: [
    {
      anchor: "paket-content-day",
      audience: "Für Unternehmen, die uns erst kennenlernen wollen",
      title: "Content Day",
      tagline: "Ein Drehtag zum Testen. Content für bis zu drei Monate.",
      features: [
        "Ganzer Drehtag in Batch-Produktion",
        "Bis zu 15 fertige Short-Form-Videos",
        "Konzept und Skripte vorab",
        "Inklusive 30 bearbeitete Fotos vom Drehtag",
        "2 Korrekturschleifen",
        "Wird voll angerechnet, wenn Sie danach Content-Partner werden",
      ],
      ctaLabel: "Content Day anfragen",
      inquiry: "Unternehmen",
      highlight: false,
    },
    {
      anchor: "paket-content-partner",
      audience: "Für Unternehmen mit laufendem Content-Bedarf",
      title: "Content-Partner",
      tagline: "Ein Drehtag im Monat. Ihr Kanal läuft.",
      features: [
        "1 Drehtag pro Monat in Batch-Produktion",
        "20 bis 25 Short-Form-Videos pro Monat",
        "Skripte, Captions und Titelbilder inklusive",
        "Inklusive 30 bearbeitete Fotos pro Drehtag",
        "Auf Wunsch ein Imagefilm oder Testimonial-Film aus demselben Drehtag",
        "Monatliches Strategiegespräch",
      ],
      ctaLabel: "Content-Partner werden",
      inquiry: "Unternehmen",
      highlight: true,
    },
    {
      anchor: "paket-full-service",
      audience: "Für Unternehmen, die Social Media komplett abgeben wollen",
      title: "Full Service",
      tagline: "Sie lehnen sich zurück. Wir übernehmen den Rest.",
      features: [
        "2 Drehtage pro Monat",
        "40+ Short-Form-Videos pro Monat",
        "Posting und Redaktionsplan inklusive",
        "Monatlicher Report mit Ihren Zahlen",
        "Fotos und Drohnenaufnahmen inklusive",
        "Meta Ads optional (Werbebudget separat)",
      ],
      ctaLabel: "Full Service anfragen",
      inquiry: "Unternehmen",
      highlight: false,
    },
    {
      anchor: "paket-events-talks",
      audience: "Für Unternehmen, Veranstalter und Agenturen",
      title: "Events & Talks",
      tagline: "Ihr Event wirkt monatelang weiter.",
      features: [
        "Eventtag mit zwei Kameras gleichzeitig",
        "Aftermovie plus Teaser schon am nächsten Tag",
        "Interviews mit Gästen, Kunden und Speakern",
        "Podcasts, Vorträge und Panel-Talks in voller Länge plus Clips",
        "Event- und Teamfotos inklusive",
        "2 Korrekturschleifen",
      ],
      ctaLabel: "Event anfragen",
      inquiry: "Event",
      highlight: false,
    },
  ],
  includedTitle: "In allen Paketen enthalten",
  included: [
    "Konzept und Skript, Live-Regiemonitor, ein fester Ansprechpartner",
    "Zwei Perspektiven gleichzeitig, jeder Moment im Kasten",
    "Fotos am selben Drehtag, ein Termin für alles",
  ],
  modalEyebrow: "Zusammenarbeit",
  modalTitle: "Pakete",
  modalFooter: "Jedes Paket wird individuell auf Ihre Ziele abgestimmt. Lassen Sie uns im kostenfreien Erstgespräch über Ihr Projekt sprechen.",
};

export const PAKETE_SCHEMA = group(160, "Pakete", {
  eyebrow: text(10, "Über-Zeile"),
  title: text(20, "Überschrift"),
  lead: longtext(30, "Info-Text", { description: "Erscheint als Tooltip am i-Symbol neben der Überschrift. Leer lassen blendet das Symbol aus." }),
  items: repeater(40, "Pakete", "title", {
    audience: text(10, "Für wen"),
    title: text(20, "Name"),
    tagline: text(30, "Kurzversprechen"),
    features: textList(40, "Leistungen"),
    ctaLabel: text(50, "Button, Beschriftung"),
    inquiry: select(60, "Thema im Kontaktformular", INQUIRY_OPTIONS, {
      description: "Wird beim Klick auf den Button im Formular vorausgewählt.",
    }),
    highlight: bool(70, "Hervorheben"),
    anchor: text(80, "Sprungmarke (id)", { advanced: true }),
  }),
  includedTitle: text(50, "„In allen Paketen“, Überschrift"),
  included: textList(60, "„In allen Paketen“, Punkte"),
  modalEyebrow: text(70, "Paket-Fenster, Über-Zeile", { advanced: true }),
  modalTitle: text(80, "Paket-Fenster, Überschrift", { advanced: true }),
  modalFooter: longtext(90, "Paket-Fenster, Schlusstext", { advanced: true }),
  sectionId: text(100, "Abschnitts-id", { advanced: true }),
});
