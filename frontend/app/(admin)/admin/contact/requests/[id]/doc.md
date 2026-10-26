# Admin: Contact / Request – Detail & Ticket-Verlauf

- **Datei:** `app/(admin)/admin/contact/requests/[id]/page.tsx`
- **URL:** `/admin/contact/requests/[id]` (dynamischer Param `id` = öffentliche `request_id`, nicht die numerische PK)
- **Verwaltet:** `contact_requests`, `contact_request_messages` (+ Storage-Bucket für Anhänge)
- **Speist öffentliche Seite(n):** keine direkte; Antworten/Statusänderungen betreffen die Kommunikation mit dem Anfragenden (E-Mail).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Anfrage laden | `contact_requests` | `getContactRequestByPublicId(admin, requestId)` (`lib/contact/repository.ts`) |
| Nachrichten laden | `contact_request_messages` | `listMessagesByRequestRowId(admin, request.id, true)` (`lib/contact/repository.ts`, inkl. interner) |
| Status/Felder ändern | `contact_requests` | `PATCH /api/admin/contact/requests/[id]` (`contact-request-admin-panel.tsx`) |
| Antwort senden | `contact_request_messages` | `POST /api/admin/contact/requests/[id]` (`contact-request-admin-panel.tsx`) |
| Anhang hochladen | Storage + `contact_request_messages` | `POST /api/admin/contact/requests/[id]/upload` (`upload/route.ts`, `admin.storage`) |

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
- `noStore()`; `notFound()` wenn `request_id` unbekannt.
- Param ist die öffentliche `request_id` (lowercased), Repository übersetzt auf numerische `id` für die Message-Abfrage.
- Schreibvorgänge laufen über API-Routen (Client-Fetch), nicht über Server Actions.
- Repository-Reads aus `lib/contact/repository.ts`; Autorisierung via Layout-Guard `requireAdminAccess()`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
