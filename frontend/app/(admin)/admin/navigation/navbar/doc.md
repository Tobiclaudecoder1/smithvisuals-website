# Admin: Navigation — Navbar

- **Datei:** `app/(admin)/admin/navigation/navbar/page.tsx`
- **URL:** `/admin/navigation/navbar`
- **Verwaltet:** `system_settings` (JSONB-Keys: `info_rail_config`, `navbar_config`)
- **Speist öffentliche Seite(n):** Info-Leiste + Logo im Header (`components/site/site-header.tsx`), geladen in `(landing)`/`(default)`-Layout.
- **Vorher:** lag unter `/admin/settings/appearance` („Darstellung").

## Lesen/Schreiben
| Aktion | Tabelle / Key | Funktion/Store (Datei) |
|---|---|---|
| Info-Leiste lesen | `system_settings` / `info_rail_config` | `getInfoRailConfig` (`lib/header/info-rail-store.ts`) |
| Info-Leiste speichern | `system_settings` / `info_rail_config` | `saveInfoRailConfig` (`lib/header/info-rail-store.ts`) |
| Navbar lesen | `system_settings` / `navbar_config` | `getNavbarConfig` (`lib/navbar/navbar-store.ts`) |
| Navbar speichern | `system_settings` / `navbar_config` | `saveNavbarConfig` (`lib/navbar/navbar-store.ts`) |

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

## Hinweise / Fallen
- Seite ist `noStore()`; beide Server-Actions rufen nach Erfolg `revalidatePath("/", "layout")`.
- Die **Menüeinträge** der Navbar liegen nicht hier, sondern in `nav_items` unter
  `/admin/navigation` (Positionen „Navbar (Startseite)" / „Navbar (Unterseiten)").
- UI-Sektionen werden aus `components/admin/settings/appearance-settings.tsx` importiert
  (`InfoRailSection`, `NavbarSection`) — dieselben Komponenten wie vor dem Umzug.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
