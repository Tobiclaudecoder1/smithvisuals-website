# AGB (DE)

- **Datei:** `app/(default)/(legal)/agb/page.tsx`
- **URL:** `/agb`
- **Chrome:** Site-Header/Footer (Nav aus `nav_items`, Variante `default`)
- **Rendering:** `dynamic = "force-dynamic"` (aus `(legal)/layout.tsx`)

## Datenquellen
| Was | Tabelle/Quelle | Lese-Funktion (Datei) |
|---|---|---|
| Rechtstext (DE) | `legal_pages` (key `agb`) | `getLegalPage("agb")` (`lib/legal/repository.ts`) |

## Inhalte editieren
- Admin: `/admin/legal` → Eintrag `agb`.

## Hinweise / Fallen
- Legal-Pattern (siehe `impressum/doc.md`). EN-Spiegelseite: `/terms-and-conditions` (gleiche Zeile, `lang="en"`).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
