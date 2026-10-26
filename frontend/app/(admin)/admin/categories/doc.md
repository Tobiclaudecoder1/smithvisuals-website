# Admin: Page Categories (Seiten-Kategorien)

- **Datei:** `app/(admin)/admin/categories/page.tsx`
- **URL:** `/admin/categories`
- **Verwaltet:** `page_categories`
- **Speist öffentliche Seite(n):** Kein direkter öffentlicher Konsument von `page_categories` im Code gefunden. Dient laut UI zur Gruppierung/Routing von Inhalten (Key, Label, optionaler `slug_prefix`). Nach Änderungen wird `revalidateNavRoutes()` aufgerufen (Navigations-/Builder-Caches).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Kategorien laden (nach `sort_order`) | `page_categories` | inline `AdminCategoriesContent` (page.tsx) |
| Kategorie anlegen/aktualisieren | `page_categories` | Server Action `saveCategory` (page.tsx) |
| Aktiv-Status umschalten | `page_categories` | Server Action `toggleCategoryActive` (page.tsx) |
| Kategorie löschen | `page_categories` | Server Action `deleteCategory` (page.tsx) |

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
- Ruft **selbst** `requireAdminAccess()` aus `lib/admin/require-admin.ts` auf (Rolle `admin` erforderlich; Nicht-Admin ⇒ Redirect `/`, Nicht-eingeloggt ⇒ `/auth/login`). Zusaetzlich zum Rollen-Guard des Layouts.

## Hinweise / Fallen
- NICHT zu verwechseln mit `/admin/kategorien` (Wettkampfklassen, Tabelle `competition_classes`).
- Validierung: `key` Pflicht, lowercase, ohne Leerzeichen; `label` Pflicht; `slug_prefix` wird von führenden `/` befreit.
- Insert setzt `is_active: true`.
- Cache-Invalidierung über `revalidateNavRoutes()` aus `lib/page-builder/cache`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
