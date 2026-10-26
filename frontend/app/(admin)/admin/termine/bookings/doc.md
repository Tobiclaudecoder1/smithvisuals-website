# Admin: Termine / Buchungen

- **Datei:** `app/(admin)/admin/termine/bookings/page.tsx`
- **URL:** `/admin/termine/bookings`
- **Verwaltet:** Buchungen + zugehörige Slots/Services (über das Appointments-Repository)
- **Speist öffentliche Seite(n):** Gegenstück zur öffentlichen Terminbuchung `/booking` bzw. `POST /api/public/bookings`. Hier werden die dort erzeugten Buchungen verwaltet.

## Lesen/Schreiben
| Aktion | Tabelle (laut Repository) | Funktion/Store (Datei) |
|---|---|---|
| Services für Filter laden | `appointment_services` | `getServices` (`lib/appointments/repository.ts`) via `GET /api/admin/services` |
| Buchungen laden (gefiltert) | `appointment_bookings` (+ Join `appointment_slots`) | `getBookings` via `GET /api/admin/appointments/bookings` |
| Buchung aktualisieren (Status) | `appointment_bookings` | `PATCH /api/admin/appointments/bookings/[id]` |
| Buchung löschen | `appointment_bookings` | `DELETE /api/admin/appointments/bookings/[id]` |

UI-Komponente: `components/admin/termine/bookings-table.tsx` (Client).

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
- **Tabellennamen-Falle (behoben, nicht wieder einbauen):** Die Pre-Drizzle-Fassung von `lib/appointments/repository.ts` fragte `appointment_services` / `appointment_bookings` / `appointment_booking_numbers` / `appointment_invite_keys` ab — Tabellen, die es nie gab. Die echten Tabellen heißen `services`, `bookings`, `booking_numbers`, `invite_keys`, `appointment_slots` (`lib/db/schema/appointments.ts`). Admin- und Public-Pfad greifen heute auf **dieselben** Drizzle-Objekte zu; die `to*Row`-Mapper im Repository übersetzen nur noch Spaltennamen auf die Row-Shapes, die API-Routen und Admin-Komponenten erwarten.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
