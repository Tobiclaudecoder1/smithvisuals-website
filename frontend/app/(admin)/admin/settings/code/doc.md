# Admin: Code & CSS

- **Datei:** `app/(admin)/admin/settings/code/page.tsx`
- **URL:** `/admin/settings/code`
- **Verwaltet:** `system_settings` (JSONB-Key: `site_injection`)
- **Speist öffentliche Seite(n):** Custom CSS und externe Skripte werden in `<head>`/`<body>` der öffentlichen Seite eingebunden (Site-Injection).

## Lesen/Schreiben
| Aktion | Tabelle / Key | Funktion/Store (Datei) |
|---|---|---|
| Code/CSS lesen | `system_settings` / `site_injection` | `getSiteInjectionConfig` (`lib/site-injection/injection-store.ts`) |
| Code/CSS speichern | `system_settings` / `site_injection` | `saveSiteInjectionConfig` (`lib/site-injection/injection-store.ts`) |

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
- Seite ist `noStore()`.
- Speichern ruft nach Erfolg `revalidatePath("/", "layout")` auf, damit Skripte/CSS sofort öffentlich wirksam werden.
- Sicherheitsrisiko: erlaubt das Einschleusen von beliebigem CSS/JS in die gesamte öffentliche Seite.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
