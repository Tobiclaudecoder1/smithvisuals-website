# Admin: Cookie-Banner

- **Datei:** `app/(admin)/admin/settings/appearance/page.tsx`
- **URL:** `/admin/settings/appearance`
- **Verwaltet:** `system_settings` (JSONB-Key: `cookie_banner`)
- **Speist öffentliche Seite(n):** Consent-Banner auf allen öffentlichen Seiten (Root-Layout).

> **Umzug:** Info-Leiste (`info_rail_config`), Navbar (`navbar_config`) und Footer
> (`footer_config`) liegen jetzt unter `/admin/navigation/navbar` bzw.
> `/admin/navigation/footer`. Diese Seite ist nur noch der Cookie-Banner.

## Lesen/Schreiben
| Aktion | Tabelle / Key | Funktion/Store (Datei) |
|---|---|---|
| Cookie-Banner lesen | `system_settings` / `cookie_banner` | `getCookieBannerConfig` (`lib/cookies/cookie-store.ts`) |
| Cookie-Banner speichern | `system_settings` / `cookie_banner` | `saveCookieBannerConfig` (`lib/cookies/cookie-store.ts`) |

## Auth
- Zugang: `requireAdminAccess()` in `app/(admin)/layout.tsx`. Das erzwingt die
  **Admin-Rolle**, nicht nur einen Login — anonym → `/auth/login`, eingeloggt
  ohne Rolle → `/`. Der Cookie-Peek im Proxy ist nur ein Vorfilter.
- Server Actions guarden sich selbst. Ein Layout guarded keine Action: jede
  `"use server"`-Funktion ist ein eigener POST-Endpoint, erreichbar fuer jeden,
  der die ID erraet. `pnpm check guards` erzwingt das.
- `/api/admin/*`-Route-Handler nutzen `requireAdminApiAuth()` — ebenfalls
  rollenprüfend, Rueckgabe `false` → 401.
- Datenzugriff laeuft ueber Drizzle (`lib/db/client`). Es gibt kein RLS und
  keine Service-Role mehr; die Autorisierung liegt vollstaendig im Code.

## Was hängt an der Einwilligung
Consent-Store: `lib/cookies/consent.ts` (localStorage-Key `cookie-consent`). Der Banner
schreibt, folgende Features lesen — ohne passende Kategorie passiert nichts:

| Kategorie-ID | Gated Feature |
|---|---|
| `analytics` | Reichweiten-Tracker `components/analytics/default-route-tracker.tsx` → `POST /api/public/analytics/pageview`. Widerruf löscht `analytics:visitor-id` / `analytics:session-id`. |
| beliebige ID | Injizierte Skripte mit `requiredCookieCategory` (`/admin/settings/code`) via `components/site-injection/gated-scripts.tsx`. |

- **Die Kategorie-ID `analytics` ist ein Vertrag** — wird sie hier umbenannt oder
  gelöscht, sendet der Tracker nie wieder (fail closed, aber still).
- Kategorien nur anlegen, wenn dahinter wirklich eine Verarbeitung steckt; die
  Beschreibung muss konkret sagen, *was* erfasst wird (siehe `lib/cookies/types.ts`).
- Server-seitig ist nichts erzwungen: `/api/public/analytics/pageview` nimmt jeden POST
  an, das Gate ist rein clientseitig (Branchen-Standard). QR-Scans (`/q/[slug]`) werden
  serverseitig geloggt und sind bewusst **nicht** über das Banner steuerbar.
- Selbst-Check der Consent-Logik: `npx tsx scripts/check-consent-gate.ts`.

## Hinweise / Fallen
- Seite ist `noStore()` (immer frische Daten).
- Die Speicher-Server-Action ruft nach Erfolg `revalidatePath("/", "layout")` auf.
- Route-Name bleibt `appearance`, damit bestehende Links/Bookmarks nicht brechen.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
