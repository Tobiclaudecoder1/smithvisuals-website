# Admin: Rezensionen (Reviews-Tab)

- **Datei:** `app/(admin)/admin/testimonials/reviews/page.tsx`
- **URL:** `/admin/testimonials/reviews`
- **Verwaltet:** `reviews` (Moderation), `testimonials` (mitgeladen über dieselbe Komponente)
- **Speist öffentliche Seite(n):** `app/api/public/reviews/route.ts` (`getApprovedReviews`) — nur `status: "approved"` ist öffentlich sichtbar.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Rezensionen lesen + Stats | `reviews` | `getReviews`/`getReviewStats` via `GET /api/admin/reviews` (`lib/testimonials/repository.ts`) |
| Genehmigen/Ablehnen/Featured/Admin-Notiz | `reviews` | `updateReview` via `PATCH /api/admin/reviews/[id]` |
| Rezension löschen | `reviews` | `deleteReview` via `DELETE /api/admin/reviews/[id]` |
| (Testimonials-Tab) | `testimonials` | wie `/admin/testimonials` |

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
- Identische Komponente wie `/admin/testimonials`, nur `defaultTab="reviews"` — dieselbe `TestimonialsManager`.
- Keine eigene Route-spezifische Logik; rein UI-seitiger Standard-Tab.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
