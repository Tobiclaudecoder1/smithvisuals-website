# Admin: Page Builder – Visueller Editor (`[slug]`)

- **Datei:** `app/(admin)/admin/pagebuilder/page/[slug]/page.tsx`
- **URL:** `/admin/pagebuilder/page/[slug]` (dynamischer Param `slug`, optional `?mode=edit`)
- **Verwaltet:** `pages`, `page_sections`, `components_section`, `components` (Lesen beim Laden; Schreiben über API-Route beim Speichern)
- **Speist öffentliche Seite(n):** Die öffentliche Builder-Route `/<slug>` (page_type = builder). Sektionen + Komponenten-Instanzen werden dort gerendert.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Seite + Sektionen + Komponenten-Instanzen laden | `pages`, `page_sections`, `components_section`, `components` | `getPageForEditorBySlug` → `fetchSectionsWithComponents` (`lib/page-builder/get-page-for-editor.ts`, `lib/page-builder/repository.ts`) |
| Verfügbare Komponenten laden | `components` (+ Registry-Fallback) | `getAvailableBuilderComponents` (`lib/page-builder/get-page-for-editor.ts`) |
| Seite speichern (Client → API) | `pages`, `page_sections`, `components_section`, `components` | `saveBuilderPageRequest` (`lib/page-builder/api/client.ts`) → `POST /api/admin/page-builder/[slug]` → `saveBuilderPageToDatabase` (`lib/page-builder/api/save-page.ts`) |
| Seite löschen (Client → API) | `pages` | `DELETE /api/admin/page-builder/[slug]` |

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
- `notFound()` bei Slugs mit `.` oder reservierten Slugs (`isReservedSlug`).
- Existiert keine Builder-Seite zum Slug, wird ein leeres Default-Seitenobjekt (status draft, keine Sektionen) zurückgegeben statt 404.
- `noStore()` – Seite ist dynamisch, kein Caching beim Laden. Speichern triggert `revalidateBuilderRoutes(slug)` in der API-Route.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
