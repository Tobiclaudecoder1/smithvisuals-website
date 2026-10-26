# Admin: Events / Übersicht

- **Datei:** `app/(admin)/admin/events/page.tsx`
- **URL:** `/admin/events`
- **Verwaltet:** `events`, `event_info_fields`, `event_registration_form_fields`
- **Speist öffentliche Seite(n):** Öffentliche Events-Liste `/events` (via `/api/public/events`) und Detailseite `/events/[slug]` (`getEventBySlug`, Tabelle `events`).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Events laden (inkl. Anmeldezähler) | `events`, `event_registrations` | `getEvents` / `getRegistrationCounts` (`lib/events/repository.ts`) via `GET /api/admin/events` |
| Event anlegen | `events` | `createEvent` (`lib/events/repository.ts`) via `POST /api/admin/events` |
| Event ändern | `events` | `updateEvent` via `PUT /api/admin/events/[id]` |
| Event löschen | `events` | `deleteEvent` via `DELETE /api/admin/events/[id]` |
| Info-Felder speichern | `event_info_fields` | `setEventInfoFields` (`/api/admin/events/[id]/info-fields`) |
| Anmeldefelder speichern/laden | `event_registration_form_fields` | `POST/GET /api/admin/events/[id]/form-fields` |

UI-Komponente: `components/admin/events/events-manager.tsx` (Client, fetcht die API-Routen).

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
- Schreibende API-Routen rufen `revalidatePath("/events")` und `revalidatePath("/api/public/events")` auf, damit die öffentliche Liste aktualisiert wird.
- Stripe/Bezahlung ist deaktiviert (Toggle `requires_payment` im Dialog ist `disabled`).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
