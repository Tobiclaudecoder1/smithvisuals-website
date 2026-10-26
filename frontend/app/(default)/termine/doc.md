# Termine (/termine)

- **Datei:** `app/(default)/termine/page.tsx`
- **URL:** `/termine`
- **Chrome:** Site-Header/Footer (Default-Gruppe)
- **Rendering:** `revalidate = 300` (async Server Component)

## Datenquellen
| Was | Tabelle/Quelle | Lese-Funktion (Datei) |
|---|---|---|
| Konkrete Termine (Liste) | `events` (`is_active = true`, sortiert nach `event_date` asc) | `getActiveEvents()` (lib/events/repository.ts) |
| Rahmen-/Framing-Texte (hero/kategorien/emptyState/cta) | `pages."termine".default_props` | `getPageDefaults("termine")` (lib/page-builder/props-store.ts) |
| Code-Fallback / Single-Source (Framing) | — | `lib/site/termine-content.ts` (`TERMINE_DEFAULTS`) |
| SEO | `page_seo` (/termine) | `getPageSeo` / `buildMetadata` (lib/seo) |

## Inhalte editieren
- **Konkrete Termine:** im **Events-Admin** `/admin/events` (Tabelle `events`). NICHT im Code — Iron Rule #1 + #3 (keine erfundenen Termine/Daten im Code).
- **Framing-Texte (Hero, Kategorien-Strip, Empty-State, CTA):** **Props-Manager** `/admin/pagebuilder/props` (Seite „termine") → ändert `pages.termine.default_props`. Merge ist section-level über `TERMINE_DEFAULTS`.
- Oder Framing-Defaults im Code: `lib/site/termine-content.ts`.

## Hinweise / Caveats
- **Events-Admin-Modul muss aktiviert sein.** Schlägt `getActiveEvents()` fehl (Tabelle fehlt / Modul aus), degradiert die Seite robust auf den Empty-State (try/catch → leere Liste).
- **Detailseite ist DB-gestützt.** Jede Termin-Zeile verlinkt auf `/events/[slug]`; die Route (`app/(default)/events/[slug]/page.tsx`) liest über `getEventBySlug()` (`lib/events/repository.ts`) aus der Tabelle `events` und rendert bei `registration_open` das `EventRegistrationForm`. Die Anmeldung selbst läuft serverseitig über `app/api/public/events/[slug]/register`.
- **Vergangene Termine** (`event_date` < heute, ISO-String-Vergleich, null-sicher) werden im Abschnitt „Rückblick" abgeschwächt (`opacity-70`) dargestellt; kommende oben unter „Demnächst".
- **Slug-Reservierung:** `/termine` ist eine Code-Route — ein Page-Builder-Slug darf sie nicht überschreiben. Reservierte Slugs stehen in `lib/page-builder/reserved-slugs.ts` (`isReservedSlug`).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
