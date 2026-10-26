# Nutzungsbedingungen (DE)

- **Datei:** `app/(default)/(legal)/nutzungsbedingungen/page.tsx`
- **URL:** `/nutzungsbedingungen`
- **Chrome:** Site-Header/Footer (Nav aus `nav_items`, Variante `default`)
- **Rendering:** `dynamic = "force-dynamic"` (aus `(legal)/layout.tsx`)

## Datenquellen
| Was | Tabelle/Quelle | Lese-Funktion (Datei) |
|---|---|---|
| Rechtstext (DE) | `legal_pages` (key `nutzungsbedingungen`) | `getLegalPage("nutzungsbedingungen")` (`lib/legal/repository.ts`) |

## Inhalte editieren
- Admin: `/admin/legal` → Eintrag `nutzungsbedingungen`.

## Hinweise / Fallen
- Legal-Pattern (siehe `impressum/doc.md`). EN-Spiegelseite: `/terms-of-use`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
