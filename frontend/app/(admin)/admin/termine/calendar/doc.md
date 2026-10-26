# Admin: Termine / Kalender

- **Datei:** `app/(admin)/admin/termine/calendar/page.tsx`
- **URL:** `/admin/termine/calendar`
- **Verwaltet:** Slots (lesend), Services (lesend, für Filter) – Monatsübersicht
- **Speist öffentliche Seite(n):** Keine direkte. Visualisiert dieselben Slots, die der öffentliche Buchungs-Flow `/booking` (`/api/public/bookings`) nutzt.

## Lesen/Schreiben
| Aktion | Tabelle (laut Repository) | Funktion/Store (Datei) |
|---|---|---|
| Services für Filter laden | `appointment_services` | `getServices` (`lib/appointments/repository.ts`) via `GET /api/admin/services` |
| Slots im Zeitraum laden | `appointment_slots` | `getSlots` via `GET /api/admin/appointments/slots?...` |

UI-Komponente: `components/admin/termine/calendar-view.tsx` (Client). Rein lesend (Monatsübersicht von Slots und Buchungen).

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
- **Tabellennamen-Falle:** `getServices` liest `appointment_services`, die migrierte Tabelle heißt `services` (öffentlicher Flow nutzt `services`/`service_slots`). `appointment_slots` ist auf beiden Seiten identisch. Diskrepanz verifizieren (siehe `bookings/doc.md`).
- Rein lesend, keine Cache-Invalidierung.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
