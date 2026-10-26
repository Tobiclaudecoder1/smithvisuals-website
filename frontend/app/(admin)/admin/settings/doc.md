# Admin: Einstellungen (Redirect)

- **Datei:** `app/(admin)/admin/settings/page.tsx`
- **URL:** `/admin/settings`
- **Verwaltet:** keine (reiner Redirect)
- **Speist öffentliche Seite(n):** keine

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Redirect auf `/admin/settings/modules` | — | `redirect()` (next/navigation) |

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
- Leitet sofort serverseitig auf die Modul-Einstellungen weiter; enthält keine Logik.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
