# Admin: Termine / Slots

- **Datei:** `app/(admin)/admin/termine/slots/page.tsx`
- **URL:** `/admin/termine/slots`
- **Verwaltet:** Zeitslots (`appointment_slots`, CRUD + Bulk), Services (lesend, für Filter/Zuordnung)
- **Speist öffentliche Seite(n):** Buchbare Slots für den öffentlichen Buchungs-Flow `/booking` (`POST /api/public/bookings` prüft/aktualisiert Slot-Verfügbarkeit).

## Lesen/Schreiben
| Aktion | Tabelle (laut Repository) | Funktion/Store (Datei) |
|---|---|---|
| Services für Filter laden | `appointment_services` | `getServices` (`lib/appointments/repository.ts`) via `GET /api/admin/services` |
| Slots laden (gefiltert) | `appointment_slots` | `getSlots` via `GET /api/admin/appointments/slots?...` |
| Slots erstellen (auch Bulk) | `appointment_slots` | `createSlot`/Bulk via `POST /api/admin/appointments/slots` |
| Slot löschen | `appointment_slots` | `DELETE /api/admin/appointments/slots/[id]` |

UI-Komponente: `components/admin/termine/slots-manager.tsx` (Client).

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
- `appointment_slots` ist der einzige Tabellenname, der zwischen Admin-Repository und Migration übereinstimmt. Der öffentliche Flow (`POST /api/public/bookings`) referenziert beim Slot-Update jedoch `service_slots` – Diskrepanz / fehlende Migration verifizieren (siehe `bookings/doc.md`).
- `getServices` liest `appointment_services` (migriert als `services`).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
