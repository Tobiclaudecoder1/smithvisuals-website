# Admin: Termine / Services

- **Datei:** `app/(admin)/admin/termine/services/page.tsx`
- **URL:** `/admin/termine/services`
- **Verwaltet:** Buchbare Services (CRUD)
- **Speist öffentliche Seite(n):** Services für den öffentlichen Buchungs-Flow `/booking` (`POST /api/public/bookings` liest den Service inkl. `auth_requirement` / `booking_number_required`).

## Lesen/Schreiben
| Aktion | Tabelle (laut Repository) | Funktion/Store (Datei) |
|---|---|---|
| Services laden | `appointment_services` | `getServices` (`lib/appointments/repository.ts`) via `GET /api/admin/services` |
| Service anlegen | `appointment_services` | `createService` via `POST /api/admin/services` |
| Service ändern | `appointment_services` | `updateService` via `PUT /api/admin/services/[id]` |
| Service löschen | `appointment_services` | `deleteService` via `DELETE /api/admin/services/[id]` |

UI-Komponenten: `page.tsx` selbst (`"use client"`, Liste) + `components/admin/termine/service-form.tsx` (Dialog zum Anlegen/Bearbeiten). Felder: name, slug, duration_minutes, price_cents, auth_requirement, active.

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
- **Tabellennamen-Falle:** Admin-Repository liest/schreibt `appointment_services`; die migrierte Tabelle heißt `services` (so liest auch der öffentliche Flow `POST /api/public/bookings`). Diskrepanz verifizieren (siehe `bookings/doc.md`).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
