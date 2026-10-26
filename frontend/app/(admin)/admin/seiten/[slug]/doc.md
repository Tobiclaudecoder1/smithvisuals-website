# Admin: Seite bearbeiten (vereinfachter Einzel-Editor)

- **Datei:** `app/(admin)/admin/seiten/[slug]/page.tsx`
- **URL:** `/admin/seiten/<slug>` (Query: `?lang=<locale>`, `?tab=inhalte|abschnitte|seo`)
- **Verwaltet:** `pages.default_props` (+ `default_props_i18n`, `widgetOrder`/`sectionVisibility`), `page_seo` (SEO-Tab), bei Builder-Seiten zusätzlich `components.default_props` (Komponenten-Gruppen)
- **Speist öffentliche Seite(n):** die jeweilige Seite (`/<slug>`, `/` bei `home`, `/services/<slug>`) inkl. Sektions-Reihenfolge/-Sichtbarkeit + Metadaten

## Zweck
Ein Editor pro Seite, drei flache Tabs:
- **Inhalte** — Feld-Editor (PropsEditorPanel, ohne Listen-Spalte), Sprach-Switcher.
- **Abschnitte** — nur Code-Seiten mit Defs in `lib/site/page-sections.ts`:
  Drag&Drop-Reihenfolge + Ein-/Ausblenden gesamt/mobil/desktop.
- **SEO** — Kern-Felder + Live-Score (`lib/seo/score.ts`), KI-Vorschläge falls verfügbar.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Editor-Daten laden (eine Seite) | `pages`, `components`, `page_sections`, `components_section` | `loadPropsEditorData(lang, { pageSlug })` (`lib/admin/page-editor-data.ts`) |
| Seiten-Props speichern | `pages` (+ `components` bei Builder-Seiten) | `savePageDefaults(...)` — erhält `widgetOrder`/`sectionVisibility` |
| Sektions-Reihenfolge/Sichtbarkeit speichern | `pages` | `savePageSectionSettings(...)` (`lib/admin/page-editor-data.ts`) |
| SEO laden/speichern (Route der Seite) | `page_seo` | inline select + `upsertPageSeoFields` (`lib/seo/admin-save.ts`) |

## Auth
- Admin-Rolle via `app/(admin)/layout.tsx`.

## Hinweise / Fallen
- `lib/admin/page-editor-data.ts` ist die Single-Source für Editor-Daten +
  Save-Logik; der alte Prop-Manager (`/admin/pagebuilder/props`) nutzt dieselben
  Funktionen. Änderungen dort wirken auf beide UIs.
- Jede Save-Aktion ruft `revalidateBuilderRoutes(slug)`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
