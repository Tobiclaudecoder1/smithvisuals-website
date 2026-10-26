# Imprint (EN, = Impressum)

- **Datei:** `app/(default)/(legal)/imprint/page.tsx`
- **URL:** `/imprint`
- **Chrome:** Site-Header/Footer (Nav aus `nav_items`, Variante `default`)
- **Rendering:** `dynamic = "force-dynamic"` (aus `(legal)/layout.tsx`)

## Datenquellen
| Was | Tabelle/Quelle | Lese-Funktion (Datei) |
|---|---|---|
| Rechtstext (EN-Variante) | `legal_pages` (key `impressum`) | `getLegalPage("impressum")` (`lib/legal/repository.ts`) |

## Inhalte editieren
- Admin: `/admin/legal` → Eintrag `impressum` (EN-Felder derselben Zeile).

## Wichtige Felder / Props
- Identische Datenquelle wie `/impressum`, gerendert mit `lang="en"`.

## Hinweise / Fallen
- Englische Spiegelseite des DE-Impressums; teilt sich die `legal_pages`-Zeile `impressum`.
- Siehe Legal-Pattern und Caching-Hinweise unter `impressum/doc.md`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
