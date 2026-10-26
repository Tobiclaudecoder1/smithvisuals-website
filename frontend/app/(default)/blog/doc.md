# Blog / Aktuelles (/blog + /blog/[slug])

- **Dateien:** `app/(default)/blog/page.tsx` (Liste) · `app/(default)/blog/[slug]/page.tsx` (Detail)
- **URL:** `/blog`, `/blog/<slug>`
- **Chrome:** Site-Header/Footer (Default-Gruppe) · `revalidate = 300`

## Datenquellen
| Was | Tabelle | Lese-Funktion |
|---|---|---|
| Veröffentlichte Beiträge | `blog_posts` (status=`published`) | `getPublishedPosts()` / `getPublishedPostBySlug()` (lib/blog/repository.ts) |
| Inhalt (Markdown→HTML) | `blog_posts.content` | `renderMarkdown()` (lib/blog/render-markdown.ts, dependency-frei) |
| SEO | `blog_posts.meta_*` + `page_seo` (/blog) | per-Post generateMetadata / `getPageSeo` |

## Inhalte editieren
- **Admin** `/admin/blog` — Beiträge anlegen/veröffentlichen (Felder: title, slug, excerpt, content [Markdown], cover_image_url, author_name, published_at, status, meta_*).

## Hinweise
- Detail rendert Markdown via eigenen Renderer (kein react-markdown; Projekt hat bewusst keine MD-Lib). Content ist admin-authored (trusted), Quelle wird vor dem Rendern HTML-escaped.
- Cover als `<img>` (nicht next/image), da `cover_image_url` beliebige Hosts sein können.
- Leerer Zustand zeigt Hinweis auf `/admin/blog`.
- `blog_posts`-Repository wurde nach versehentlichem Löschen der Route neu angelegt.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
