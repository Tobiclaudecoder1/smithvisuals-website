# Admin: Blog-Editor (Erstellen / Bearbeiten)

- **Datei:** `app/(admin)/admin/blog/[id]/page.tsx`
- **URL:** `/admin/blog/[id]` (dynamischer Param `id`; Sonderwert `id="new"` für neuen Post, sonst numerische Post-ID)
- **Verwaltet:** `blog_posts`, `blog_post_categories` (Verknüpfung); liest `blog_categories`
- **Speist öffentliche Seite(n):** Einzelartikel `/blog/[slug]` und Blog-Index `/blog` (über `revalidateBlogRoutes`).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Post laden (bei vorhandener ID) | `blog_posts` | inline `AdminBlogEditorContent` (page.tsx) |
| Zugeordnete Kategorie-IDs laden | `blog_post_categories` | inline (page.tsx) |
| Alle Kategorien laden | `blog_categories` | inline (page.tsx) |
| Post anlegen/aktualisieren (inkl. `published_at`, `meta_*`, `reading_time_minutes`) | `blog_posts` | Server Action `savePost` (page.tsx) |
| Kategorie-Zuordnungen neu setzen (delete + insert) | `blog_post_categories` | Server Action `savePost` (page.tsx) |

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
- Dynamischer Param `id`: `"new"` ⇒ Insert; ungültige/nicht-numerische ID ⇒ `notFound()`; ID ohne Treffer ⇒ `notFound()`.
- Cache-Invalidierung über `revalidateBlogRoutes(slug)` (`lib/blog/cache.ts`) nach `savePost`.
- KI-Hilfen (Excerpt, Meta-Title/Description, Content) aus `lib/ai/ai-actions`, nur wenn `isAiAvailable()` (`lib/ai/ai-helper`) true ist.
- `published_at` wird beim ersten Veröffentlichen gesetzt, falls noch leer.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
