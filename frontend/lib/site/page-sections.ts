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
    { key: "hero", label: "Showreel" },
    { key: "clients", label: "Kundenlogos" },
    { key: "work", label: "Ausgewählte Arbeiten" },
    { key: "intro", label: "Vorstellung" },
    { key: "services", label: "Leistungen" },
    { key: "testimonials", label: "Kundenstimmen" },
    { key: "process", label: "Ablauf" },
    { key: "cta", label: "Aufruf (CTA)" },
  ],
  portfolio: [
    { key: "hero", label: "Kopfbereich" },
    { key: "projects", label: "Projekt-Raster" },
    { key: "cta", label: "Aufruf (CTA)" },
  ],
  leistungen: [
    { key: "hero", label: "Kopfbereich" },
    { key: "disciplines", label: "Disziplinen" },
    { key: "packages", label: "Pakete" },
    { key: "why", label: "Warum Smith Visuals" },
    { key: "gear", label: "Equipment" },
    { key: "cta", label: "Aufruf (CTA)" },
  ],
  "ueber-mich": [
    { key: "hero", label: "Kopfbereich" },
    { key: "story", label: "Story" },
    { key: "values", label: "Arbeitsweise" },
    { key: "herzensprojekt", label: "Herzensprojekt" },
    { key: "set", label: "Am Set" },
    { key: "cta", label: "Aufruf (CTA)" },
  ],
  kontakt: [
    { key: "hero", label: "Kopfbereich" },
    { key: "form", label: "Formular & Direktkontakt" },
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
