# Admin: Termine / Codes & Keys

- **Datei:** `app/(admin)/admin/termine/keys/page.tsx`
- **URL:** `/admin/termine/keys`
- **Verwaltet:** Buchungsnummern + Invite Keys (CRUD), Services (lesend)
- **Speist öffentliche Seite(n):** Liefert die Codes, die der öffentliche Buchungs-Flow `POST /api/public/bookings` zur Authentifizierung/Validierung prüft (Buchungsnummern bzw. Invite Keys je nach `auth_requirement` des Service).

## Lesen/Schreiben
| Aktion | Tabelle (laut Repository) | Funktion/Store (Datei) |
|---|---|---|
| Services laden | `appointment_services` | `getServices` (`lib/appointments/repository.ts`) via `GET /api/admin/services` |
| Buchungsnummern laden | `appointment_booking_numbers` | `getBookingNumbers` via `GET /api/admin/appointments/booking-numbers` |
| Buchungsnummern generieren | `appointment_booking_numbers` | `createBookingNumbers` via `POST /api/admin/appointments/booking-numbers` |
| Invite Keys laden | `appointment_invite_keys` | `getInviteKeys` via `GET /api/admin/appointments/invite-keys` |
| Invite Key anlegen | `appointment_invite_keys` | `POST /api/admin/appointments/invite-keys` |
| Invite Key löschen/ändern | `appointment_invite_keys` | weitere Aufrufe an `/api/admin/appointments/invite-keys` |

UI-Komponente: `components/admin/termine/keys-manager.tsx` (Client).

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
- **Tabellennamen-Falle:** Admin-Repository liest `appointment_booking_numbers` / `appointment_invite_keys` / `appointment_services`. Die migrierten Tabellen heißen `booking_numbers`, `invite_keys`, `services` – und der öffentliche Flow `POST /api/public/bookings` validiert gegen `booking_numbers` / `invite_keys`. Admin- und Public-Pfad zeigen scheinbar auf **unterschiedliche** Tabellennamen; vor produktivem Einsatz verifizieren.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
