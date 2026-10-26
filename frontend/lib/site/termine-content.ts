// Code-Defaults für die Termine-Seite — neutrale Platzhalter-Inhalte.
// Editierbar unter /admin/seiten/termine. Die Termine selbst kommen aus der
// DB (Admin → Termine, lib/events/repository.ts).

export type TermineKategorie = { title: string; text: string };

export type TermineContent = {
  hero: { eyebrow: string; title: string; lead: string };
  kategorien: TermineKategorie[];
  termineListe: {
    sortierung: "naechste-zuerst" | "neueste-zuerst";
    anzahl: number;
    vergangeneAnzeigen: boolean;
  };
  emptyState: { title: string; text: string };
  cta: { title: string; lead: string; primaryLabel: string; primaryHref: string };
};

export const TERMINE_DEFAULTS: TermineContent = {
  hero: {
    eyebrow: "Termine",
    title: "Termine & Veranstaltungen",
    lead: "Alle kommenden und vergangenen Termine im Überblick.",
  },
  kategorien: [
    { title: "Veranstaltungen", text: "Öffentliche Termine zum Vormerken." },
    { title: "Sprechstunden", text: "Persönlicher Austausch nach Anmeldung." },
    { title: "Workshops", text: "Themenformate mit begrenzter Teilnehmerzahl." },
    { title: "Sonstiges", text: "Weitere Termine und Aktionen." },
  ],
  termineListe: {
    sortierung: "naechste-zuerst",
    anzahl: 0,
    vergangeneAnzeigen: true,
  },
  emptyState: {
    title: "Aktuell keine Termine",
    text: "Neue Termine erscheinen hier, sobald sie veröffentlicht sind.",
  },
  cta: {
    title: "Fragen zu einem Termin?",
    lead: "Nachricht schreiben — Antwort folgt in der Regel innerhalb weniger Tage.",
    primaryLabel: "Kontakt aufnehmen",
    primaryHref: "/contact",
  },
};
