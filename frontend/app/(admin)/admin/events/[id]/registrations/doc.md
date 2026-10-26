# Admin: Events / Anmeldungen

- **Datei:** `app/(admin)/admin/events/[id]/registrations/page.tsx`
- **URL:** `/admin/events/[id]/registrations` (dynamischer Param `id` = Event-UUID)
- **Verwaltet:** `event_registrations` (lesen/schreiben), `events` (lesend, für Header)
- **Speist öffentliche Seite(n):** Gegenstück zur öffentlichen Anmeldung über `/events/[slug]` bzw. `POST /api/public/events/[slug]/register`, die Zeilen in `event_registrations` erzeugt. Diese Seite verwaltet diese Anmeldungen.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Anmeldungen laden | `event_registrations` | `GET /api/admin/events/[id]/registrations` → `getRegistrations` (`lib/events/repository.ts`) |
| Event-Header laden | `events` | `GET /api/admin/events/[id]` → `getEventById` |
| Status ändern (confirmed/cancelled/waitlist) | `event_registrations` | `PATCH /api/admin/events/[id]/registrations/[regId]` → `updateRegistrationStatus` |
| Anmeldung löschen | `event_registrations` | `DELETE /api/admin/events/[id]/registrations/[regId]` → `deleteRegistration` |
| CSV-Export | (clientseitig) | aus geladenen Daten, inkl. `form_data` Spalten |

UI-Komponente: `components/admin/events/registrations-table.tsx` (Client). Dynamische Params: `id` (Event), `regId` (Anmeldung) in der Sub-Route.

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
- `payment_status` (free/pending/paid/refunded) wird angezeigt; Bezahlung ist faktisch deaktiviert (Stripe nicht konfiguriert).
- `form_data` (JSON) enthält die dynamischen Anmeldefelder und wird im CSV-Export flachgezogen.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
