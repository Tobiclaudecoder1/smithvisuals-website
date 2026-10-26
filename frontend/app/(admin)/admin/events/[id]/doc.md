# Admin: Events / Event-Detail

- **Datei:** `app/(admin)/admin/events/[id]/page.tsx`
- **URL:** `/admin/events/[id]` (dynamischer Param `id` = Event-UUID)
- **Verwaltet:** `events` (lesend), `event_registrations` (lesend, für Statistik)
- **Speist öffentliche Seite(n):** Indirekt – zeigt nur Detail-/Statistikansicht eines Events, das öffentlich unter `/events/[slug]` erscheint.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Event laden | `events` | `GET /api/admin/events/[id]` → `getEventById` (`lib/events/repository.ts`) |
| Anmeldungen laden (Statistik: gesamt/bestätigt/ausstehend/storniert/Warteliste) | `event_registrations` | `GET /api/admin/events/[id]/registrations` → `getRegistrations` |

UI-Komponente: `components/admin/events/event-detail-panel.tsx` (Client). Diese Seite schreibt selbst nichts; Bearbeiten verlinkt nach `/admin/events?edit={id}`, Anmeldungen nach `/admin/events/[id]/registrations`.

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
- Rein lesende Seite – keine Cache-Invalidierung.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
