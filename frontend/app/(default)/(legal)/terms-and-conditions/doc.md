# Terms and Conditions (EN, = AGB)

- **Datei:** `app/(default)/(legal)/terms-and-conditions/page.tsx`
- **URL:** `/terms-and-conditions`
- **Chrome:** Site-Header/Footer (Nav aus `nav_items`, Variante `default`)
- **Rendering:** `dynamic = "force-dynamic"` (aus `(legal)/layout.tsx`)

## Datenquellen
| Was | Tabelle/Quelle | Lese-Funktion (Datei) |
|---|---|---|
| Rechtstext (EN-Variante) | `legal_pages` (key `agb`) | `getLegalPage("agb")` (`lib/legal/repository.ts`) |

## Inhalte editieren
- Admin: `/admin/legal` → Eintrag `agb` (EN-Felder).

## Hinweise / Fallen
- EN-Spiegelseite der `/agb`; teilt die `legal_pages`-Zeile `agb`, gerendert mit `lang="en"`.
- Legal-Pattern siehe `impressum/doc.md`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
