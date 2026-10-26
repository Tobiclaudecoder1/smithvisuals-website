# Datenschutz (DE)

- **Datei:** `app/(default)/(legal)/datenschutz/page.tsx`
- **URL:** `/datenschutz`
- **Chrome:** Site-Header/Footer (Nav aus `nav_items`, Variante `default`)
- **Rendering:** `dynamic = "force-dynamic"` (aus `(legal)/layout.tsx`)

## Datenquellen
| Was | Tabelle/Quelle | Lese-Funktion (Datei) |
|---|---|---|
| Rechtstext (DE) | `legal_pages` (key `datenschutz`) | `getLegalPage("datenschutz")` (`lib/legal/repository.ts`) |

## Inhalte editieren
- Admin: `/admin/legal` → Eintrag `datenschutz`.

## Hinweise / Fallen
- Legal-Pattern (siehe `impressum/doc.md`). EN-Spiegelseite: `/privacy-policy`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
