# Impressum (DE)

- **Datei:** `app/(default)/(legal)/impressum/page.tsx`
- **URL:** `/impressum`
- **Chrome:** Site-Header/Footer (Nav aus `nav_items`, Variante `default`)
- **Rendering:** `dynamic = "force-dynamic"` (gesetzt im `(legal)/layout.tsx` für alle Legal-Seiten)

## Datenquellen
| Was | Tabelle/Quelle | Lese-Funktion (Datei) |
|---|---|---|
| Rechtstext (DE) | `legal_pages` (key `impressum`) | `getLegalPage("impressum")` (`lib/legal/repository.ts`) |

## Inhalte editieren
- Admin: `/admin/legal` → Eintrag `impressum` (DE-/EN-Inhalt in derselben Zeile).

## Wichtige Felder / Props
- `getLegalPage(key)` liefert eine `legal_pages`-Zeile; `LegalPageView` rendert mit `lang="de"`.

## Hinweise / Fallen
- Legal-Pattern (alle 8 Seiten identisch): dünner Wrapper, der `getLegalPage(<key>)` aufruft und `<LegalPageView page lang>` rendert. `lang` wählt nur die Sprachvariante der Zeile.
- Key-/Sprach-Mapping: `impressum` (DE) ↔ `/imprint` (EN); `agb` ↔ `/terms-and-conditions`; `datenschutz` ↔ `/privacy-policy`; `nutzungsbedingungen` ↔ `/terms-of-use`.
- Cache: `getLegalPage` ist `unstable_cache` mit `revalidate: false` — nur per Tag invalidiert (Admin-Speichern). Layout erzwingt zusätzlich dynamisches Rendering.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
