# Admin: Dashboard (Root)

- **Datei:** `app/(admin)/admin/page.tsx`
- **URL:** `/admin`
- **Verwaltet:** keine eigene Tabelle — reine Read-only-Aggregation. Liest (Zähler/Statistiken) aus: `pages`, `components`, `contact_requests`, `contact_form_templates`, `page_view_events`, `services`, `appointment_slots`, `bookings`, `blog_posts`, `blog_categories`, `testimonials`, `reviews` sowie Auth-User (`listAllManagedUsers`).
- **Speist öffentliche Seite(n):** keine direkt. Der Cache-Reset-Button invalidiert öffentliche Builder-/Service-/Contact-Routen und Layouts (`/`, `/admin`).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Pages-Zähler (total/published) | `pages` | inline `admin.from("pages")` (`page.tsx`) |
| Komponenten-Stats | `components` | inline `admin.from("components")` |
| Ticket-Stats | `contact_requests` | inline |
| „general“-Formular vorhanden/aktiv | `contact_form_templates` | inline (`.eq("key","general")`) |
| Analytics-Summary (30 Tage) | `page_view_events` | `buildAnalyticsSummary` (`lib/analytics/summary.ts`) |
| Termine-Stats | `services`, `appointment_slots`, `bookings` | inline |
| Blog-Stats | `blog_posts`, `blog_categories` | inline |
| Testimonials/Reviews | `testimonials`, `reviews` | inline |
| User-Logins | `auth_user` (better-auth) | `listAllManagedUsers` (`lib/admin/users.ts`) |
| Cache-Reset (Server Action) | — (kein DB-Write) | `clearAllCachesAction` -> `revalidateBuilderRoutes/...`, `revalidateTag`, `revalidatePath` |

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
- `noStore()` + `await connection()` -> Seite ist dynamisch, nie gecached.
- Cache-Reset-Action invalidiert Tags (`service-pages`, `MENU_SERVICES_TAG`, `builder:scope:default`) und Routen; setzt `?cacheCleared=1` / `?cacheError=...`.
- Warnbanner, wenn kein aktives Kontaktformular mit `key="general"` existiert (`contact_form_templates`).
- `propsStoreResult` ist hartkodiert leer (Platzhalter), keine echte Abfrage.

## UI-Aufbau (seit Redesign)
Rendering liegt in `components/admin/admin-dashboard.tsx` — **Server-Komponente**, kein
`"use client"`, kein localStorage. Die frühere Widget-Sortierung/Sichtbarkeit
(`admin-dashboard-grid.tsx`, Drag/Edit-Mode, `admin-dashboard:layout:v2`) wurde ersatzlos
entfernt.

Reihenfolge: Begrüßung → **Zu erledigen** (nur Punkte, die zutreffen:
fehlendes Kontaktformular, offene Tickets, wartende Bewertungen, Entwürfe) → Schnellzugriff →
vier Kennzahlen → Besucher-Chart + Top-Seiten → `<details>` **Technik & System** (Zähler,
Referrer, Logins, Cache-Reset), standardmäßig zugeklappt.

`getClock()` kapselt den Uhrzeit-Zugriff (Begrüßung), analog zu
`getWindowSince()` — impure Date-Reads bleiben außerhalb des Renders.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
