# Admin: Testimonials & Rezensionen

- **Datei:** `app/(admin)/admin/testimonials/page.tsx`
- **URL:** `/admin/testimonials` (Standard-Tab „Testimonials“)
- **Verwaltet:** `testimonials` (CRUD), `reviews` (Moderation)
- **Speist öffentliche Seite(n):** `app/api/public/testimonials/route.ts` (`getActiveTestimonials`/`getFeaturedTestimonials`) und `app/api/public/reviews/route.ts` (`getApprovedReviews`).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Testimonials lesen | `testimonials` | `getTestimonials` via `GET /api/admin/testimonials` |
| Testimonial anlegen/ändern/löschen | `testimonials` | `createTestimonial`/`updateTestimonial`/`deleteTestimonial` via `/api/admin/testimonials[/[id]]` (`lib/testimonials/repository.ts`) |
| Rezensionen lesen (Tab „Rezensionen“) | `reviews` | `getReviews`/`getReviewStats` via `GET /api/admin/reviews` |
| Rezension moderieren (`status`, `is_featured`, `admin_note`) / löschen | `reviews` | `updateReview`/`deleteReview` via `/api/admin/reviews/[id]` (PATCH/DELETE) |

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
- Seite rendert Client-Komponente `components/admin/testimonials/testimonials-manager.tsx`; Daten via `fetch` auf `/api/admin/testimonials` und `/api/admin/reviews`.
- Modul-Toggle `testimonials` (`MODULE_SIDEBAR_MAP`) blendet Sidebar-Eintrag aus und gated die API.
- Rezensionen werden öffentlich mit `status: "pending"` erstellt; nur `approved` erscheint öffentlich.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
