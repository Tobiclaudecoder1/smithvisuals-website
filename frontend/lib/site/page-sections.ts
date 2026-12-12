// ---------------------------------------------------------------------------
// Sektions-Definitionen pro Code-Seite: Reihenfolge + deutsche Labels.
// Single-Source für:
//   - Frontend-Rendering (OrderedSections, components/site/ordered-sections.tsx)
//   - Admin-Panel „Abschnitte & Reihenfolge" (/admin/seiten/<slug>, Prop Manager)
// Reihenfolge hier = Default-Reihenfolge; User-Reihenfolge liegt in
// pages.default_props.widgetOrder, Sichtbarkeit in ...sectionVisibility.
// Keys ohne Prop-Gruppe (statische Sektionen) sind trotzdem aufgeführt,
// damit sie ein-/ausblendbar und verschiebbar sind.
// ---------------------------------------------------------------------------

export type SectionDef = { key: string; label: string };

export const PAGE_SECTION_DEFS: Record<string, SectionDef[]> = {
  home: [
    { key: "heroSplit", label: "Kopfbereich" },
    { key: "heroIntro", label: "Einleitung mit Kennzahlen" },
    { key: "logos", label: "Kundenlogos" },
    { key: "zielgruppen", label: "Ziele nach Zielgruppe" },
    { key: "leistungen", label: "Leistungen" },
    { key: "portfolio", label: "Ausgewählte Projekte" },
    { key: "kennzahlen", label: "Kennzahlen" },
    { key: "stimmen", label: "Kundenstimmen" },
    { key: "faqKurz", label: "Häufige Fragen (Auswahl)" },
    { key: "kontakt", label: "Kontakt" },
  ],
  leistungen: [
    { key: "leistungen", label: "Kopfbereich mit Leistungen" },
    { key: "shortForm", label: "Ein Drehtag" },
    { key: "chance", label: "Instagram-Abschnitt" },
    { key: "usp", label: "So arbeite ich" },
    { key: "komplett", label: "Komplett-Betreuung" },
    { key: "ablauf", label: "Mein Ablauf" },
    { key: "pakete", label: "Pakete" },
    { key: "kontakt", label: "Kontakt" },
  ],
  "ueber-mich": [
    { key: "ueberMich", label: "Über mich" },
    { key: "film", label: "Herzensprojekt" },
    { key: "kontakt", label: "Kontakt" },
  ],
  projekte: [
    { key: "uebersicht", label: "Projektübersicht" },
    { key: "kontakt", label: "Kontakt" },
  ],
  faq: [
    { key: "faq", label: "Häufige Fragen" },
    { key: "kontakt", label: "Kontakt" },
  ],
  kontakt: [{ key: "kontakt", label: "Kontakt" }],
  events: [
    { key: "hero", label: "Kopfbereich" },
    { key: "formate", label: "Formate" },
    { key: "referenzen", label: "Referenzen" },
    { key: "paket", label: "Event-Paket" },
    { key: "faq", label: "Häufige Fragen" },
    { key: "kontakt", label: "Kontakt" },
  ],
  termine: [
    { key: "hero", label: "Hero" },
    { key: "kategorien", label: "Kategorien" },
    { key: "termineListe", label: "Termin-Liste" },
    { key: "cta", label: "Aufruf (CTA)" },
  ],
};

import { isReservedSlug } from "@/lib/page-builder/reserved-slugs";

/** Statische Code-Routen ohne Sektions-Defs (kein getPageDefaults / Spezial-Rendering). */
const EXTRA_CODE_SLUGS = ["bildnachweise"];

/**
 * Slugs deren öffentliche Seite fest im Code liegt — im Page Builder NICHT
 * editierbar (Editor macht notFound für reservierte Slugs; Rendering kommt
 * aus app/(default)/<slug>/page.tsx statt aus page_sections).
 */
export function isCodePage(slug: string): boolean {
  return slug in PAGE_SECTION_DEFS || EXTRA_CODE_SLUGS.includes(slug) || isReservedSlug(slug);
}
