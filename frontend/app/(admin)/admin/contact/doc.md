# Admin: Contact Center (Übersicht)

- **Datei:** `app/(admin)/admin/contact/page.tsx`
- **URL:** `/admin/contact`
- **Verwaltet:** keine Schreibvorgänge (reines Dashboard); liest `contact_form_templates`, `contact_requests`
- **Speist öffentliche Seite(n):** indirekt – verlinkt/überwacht die öffentliche Kontaktseite `/contact` (nutzt Formular mit Key `general`).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Templates zählen | `contact_form_templates` | `select("id,key,is_active")` in `page.tsx` |
| Letzte 10 Tickets | `contact_requests` | `select(...).order(last_message_at desc).limit(10)` in `page.tsx` |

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
- `noStore()` (unstable_noStore) → keine Caches, immer frische Daten.
- Warn-Banner, wenn kein aktives `general`-Formular existiert (öffentliche `/contact` würde sonst nicht funktionieren).
- Drizzle (`lib/contact/repository.ts`) ohne Owner-Filter; der `(admin)`-Layout-Guard `requireAdminAccess()` ist die Autorisierung.
- Detail-Links zeigen auf `/admin/contact/requests/{request_id}` (öffentliche request_id, nicht numerische id).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
