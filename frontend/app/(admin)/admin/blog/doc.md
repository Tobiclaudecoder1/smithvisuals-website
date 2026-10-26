# Admin: Blog (Übersicht / Liste)

- **Datei:** `app/(admin)/admin/blog/page.tsx`
- **URL:** `/admin/blog`
- **Verwaltet:** `blog_posts`, `blog_categories`, `blog_post_categories` (Verknüpfungstabelle)
- **Speist öffentliche Seite(n):** Blog-Index `/blog` und Einzelartikel `/blog/[slug]` (über Cache-Tags `blog:posts`, `blog:categories`, `blog:post:<slug>`).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Posts laden (max. 500, nach `updated_at`) | `blog_posts` | inline Drizzle-Select in `AdminBlogContent` (page.tsx) |
| Kategorien laden | `blog_categories` | inline (page.tsx) |
| Post↔Kategorie-Mappings laden | `blog_post_categories` | inline (page.tsx) |
| Post löschen | `blog_posts` | Server Action `deletePost` (page.tsx) |
| Post-Status ändern (+ `published_at` setzen) | `blog_posts` | Server Action `updatePostStatus` (page.tsx) |
| Kategorie anlegen | `blog_categories` | Server Action `createCategory` (page.tsx) |
| Kategorie löschen | `blog_categories` | Server Action `deleteCategory` (page.tsx) |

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
- Modul-Gate: `blog`. Ist das Modul aus, antwortet die Route mit **404**
  (`notFound()` im Default-Export, vor der `<Suspense>`-Grenze) und der
  Sidebar-Eintrag verschwindet. Schalter unter `/admin/settings/modules`.

## Hinweise / Fallen
- Cache-Invalidierung über `revalidateBlogRoutes(slug?)` aus `lib/blog/cache.ts`: revalidiert Tags `blog:posts`, `blog:categories`, optional `blog:post:<slug>` sowie Pfade `/blog`, `/admin/blog`, `/blog/<slug>`.
- `noStore()` erzwingt dynamisches Rendering (keine Page-Caches der Adminliste).
- Server Action `createCategory` slugifiziert den Slug (`toLowerCase`, Leerzeichen → `-`).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
