# Admin: Contact / Open Tickets (Liste)

- **Datei:** `app/(admin)/admin/contact/tickets/page.tsx`
- **URL:** `/admin/contact/tickets`
- **Verwaltet:** liest `contact_requests` (Tickets); Schreibvorgänge erfolgen erst in der Detailseite
- **Speist öffentliche Seite(n):** keine direkte; Tickets entstehen aus Submissions der öffentlichen `/contact`-Formulare.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Tickets laden (max. 200) | `contact_requests` | `select(...).order(last_message_at desc).limit(200)` in `page.tsx` |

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
- `noStore()` → keine Caches.
- Kennzahlen (Open/Closed) werden clientnah aus `status` berechnet: offen = nicht `closed`/`resolved`.
- Zeilen-Links zeigen auf `/admin/contact/requests/{request_id}` (öffentliche request_id).
- `listContactRequests()` ohne Owner-Filter (Layout-Guard `requireAdminAccess()`); UI: `components/admin/contact/tickets-table`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
