import type { PageSchema } from "./types";

export const TERMINE_SCHEMA: PageSchema = {
  hero: {
    type: "group",
    order: 10,
    label: "Kopfbereich",
    description: "Der erste Bildschirm der Termin-Seite über der Kategorien-Leiste.",
    schema: {
      eyebrow: {
        type: "text",
        order: 10,
        label: "Über-Zeile",
        description: "Kleine Zeile über der Überschrift.",
      },
      title: { type: "text", order: 20, label: "Überschrift" },
      lead: {
        type: "longtext",
        order: 30,
        label: "Einleitungstext",
        description: "Absatz unter der Überschrift, der die Terminseite erklärt.",
      },
    },
  },

  kategorien: {
    type: "repeater",
    order: 20,
    label: "Termin-Arten",
    description: "Die vier Kacheln unter dem Kopfbereich, die erklären, welche Arten von Terminen es gibt.",
    itemTitleKey: "title",
    itemSchema: {
      title: { type: "text", order: 10, label: "Überschrift der Kachel" },
      text: { type: "longtext", order: 20, label: "Beschreibung" },
    },
  },

  termineListe: {
    type: "group",
    order: 30,
    label: "Anzeige der Terminliste",
    description:
      "Steuert nur die Darstellung; die Termine selbst werden unter Admin → Termine gepflegt.",
    schema: {
      sortierung: {
        type: "select",
        order: 10,
        label: "Reihenfolge der kommenden Termine",
        description: "Ob der nächste Termin oben steht oder der am weitesten entfernte.",
        options: [
          { value: "naechste-zuerst", label: "Nächster Termin zuerst" },
          { value: "neueste-zuerst", label: "Spätester Termin zuerst" },
        ],
      },
      anzahl: {
        type: "number",
        order: 20,
        label: "Maximale Anzahl je Block",
        description: "Begrenzt kommende und vergangene Termine getrennt. 0 bedeutet: alle anzeigen.",
      },
      vergangeneAnzeigen: {
        type: "boolean",
        order: 30,
        label: "Vergangene Termine zeigen",
        description: "Blendet den Rückblick unter den kommenden Terminen ein oder aus.",
      },
    },
  },

  emptyState: {
    type: "group",
    order: 40,
    label: "Hinweis, wenn keine Termine da sind",
    description: "Wird nur angezeigt, solange kein einziger Termin veröffentlicht ist.",
    schema: {
      title: { type: "text", order: 10, label: "Überschrift" },
      text: { type: "longtext", order: 20, label: "Text" },
    },
  },

  cta: {
    type: "group",
    order: 50,
    label: "Aufruf am Seitenende",
    description: "Blauer Block ganz unten; der Button erscheint auch im Hinweis „keine Termine“.",
    schema: {
      title: { type: "text", order: 10, label: "Überschrift" },
      lead: { type: "longtext", order: 20, label: "Text" },
      primaryLabel: { type: "text", order: 30, label: "Beschriftung des Buttons" },
      primaryHref: {
        type: "text",
        order: 40,
        label: "Ziel des Buttons",
        description: "Interner Pfad, z. B. /contact.",
        advanced: true,
      },
    },
  },
};
