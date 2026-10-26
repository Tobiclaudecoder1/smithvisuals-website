# Terms of Use (EN, = Nutzungsbedingungen)

- **Datei:** `app/(default)/(legal)/terms-of-use/page.tsx`
- **URL:** `/terms-of-use`
- **Chrome:** Site-Header/Footer (Nav aus `nav_items`, Variante `default`)
- **Rendering:** `dynamic = "force-dynamic"` (aus `(legal)/layout.tsx`)

## Datenquellen
| Was | Tabelle/Quelle | Lese-Funktion (Datei) |
|---|---|---|
| Rechtstext (EN-Variante) | `legal_pages` (key `nutzungsbedingungen`) | `getLegalPage("nutzungsbedingungen")` (`lib/legal/repository.ts`) |

## Inhalte editieren
- Admin: `/admin/legal` → Eintrag `nutzungsbedingungen` (EN-Felder).

## Hinweise / Fallen
- EN-Spiegelseite der `/nutzungsbedingungen`; teilt die `legal_pages`-Zeile, `lang="en"`.
- Legal-Pattern siehe `impressum/doc.md`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
