# Admin: Events / Zahlungsübersicht

- **Datei:** `app/(admin)/admin/events/payments/page.tsx`
- **URL:** `/admin/events/payments`
- **Verwaltet:** `events` (lesend), `event_registrations` (lesend, Aggregation von `payment_status` / `payment_amount_cents`)
- **Speist öffentliche Seite(n):** Keine. Reine interne Auswertung kostenpflichtiger Events.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Kostenpflichtige Events laden | `events` | `GET /api/admin/events?payment=true` → `getEvents` (`lib/events/repository.ts`) |
| Anmeldungen je Event laden + Zahlstatus aggregieren | `event_registrations` | `GET /api/admin/events/[id]/registrations` → `getRegistrations` |

Die Seite ist eine reine Client-Seite (`"use client"` direkt in `page.tsx`), keine eigene UI-Komponente. Aggregation (paid/pending/free/refunded, Umsatz aus `payment_amount_cents`) erfolgt clientseitig.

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
- **Stripe ist nicht konfiguriert** – die Seite zeigt einen Hinweis „Zahlungssystem in Vorbereitung“; alle Events gelten faktisch als kostenlos. Statistiken sind vorbereitet, aber praktisch leer.
- N+1-Fetch: pro Event ein zusätzlicher Request an die Registrations-API.
- Rein lesend, keine Cache-Invalidierung.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
