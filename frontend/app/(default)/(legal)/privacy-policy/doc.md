# Privacy Policy (EN, = Datenschutz)

- **Datei:** `app/(default)/(legal)/privacy-policy/page.tsx`
- **URL:** `/privacy-policy`
- **Chrome:** Site-Header/Footer (Nav aus `nav_items`, Variante `default`)
- **Rendering:** `dynamic = "force-dynamic"` (aus `(legal)/layout.tsx`)

## Datenquellen
| Was | Tabelle/Quelle | Lese-Funktion (Datei) |
|---|---|---|
| Rechtstext (EN-Variante) | `legal_pages` (key `datenschutz`) | `getLegalPage("datenschutz")` (`lib/legal/repository.ts`) |

## Inhalte editieren
- Admin: `/admin/legal` → Eintrag `datenschutz` (EN-Felder).

## Hinweise / Fallen
- EN-Spiegelseite der `/datenschutz`; teilt die `legal_pages`-Zeile `datenschutz`, `lang="en"`.
- Legal-Pattern siehe `impressum/doc.md`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
