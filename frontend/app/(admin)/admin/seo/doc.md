# Admin: SEO

- **Datei:** `app/(admin)/admin/seo/page.tsx`
- **URL:** `/admin/seo`
- **Verwaltet:** `page_seo` (SEO-Einträge je Route), `system_settings` (Sitemap-Konfiguration, Key `sitemap_config`). Liest zusätzlich `pages` und `blog_posts` (nur zur Route-Erkennung).
- **Speist öffentliche Seite(n):** Metadaten aller Routen über `getPageSeo(route)` → `buildMetadata` (`lib/seo/get-page-seo.ts`), sowie `/sitemap.xml` und `/robots.txt` (über Sitemap-Konfiguration).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| SEO-Einträge laden (nach `route`) | `page_seo` | inline `AdminSeoContent` (page.tsx) |
| Veröffentlichte Seiten laden (Route-Erkennung) | `pages` | inline (page.tsx) — nur lesend |
| Veröffentlichte Blog-Posts laden (Route-Erkennung) | `blog_posts` | inline (page.tsx) — nur lesend |
| Sitemap-Config laden | `system_settings` | `getSitemapConfig` (`lib/seo/sitemap-config.ts`) |
| SEO-Eintrag anlegen/aktualisieren | `page_seo` | Server Action `saveSeo` (page.tsx) |
| SEO-Eintrag löschen | `page_seo` | Server Action `deleteSeo` (page.tsx) |
| Sitemap-Config speichern (upsert auf `key`) | `system_settings` | `saveSitemapConfig` (`lib/seo/sitemap-config.ts`) via Server Action `handleSaveSitemapConfig` |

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
- Cache-Invalidierung der SEO-Einträge über `revalidateSeoRoutes(route?)` (`lib/seo/cache.ts`): Tag `seo:pages`, route-spezifisch `seo:route:<route>` + `revalidatePath(route)`.
- `getPageSeo` cached pro Route mit `revalidate: 600` plus Tags — Änderungen schlagen erst nach Tag-Revalidierung (durch `saveSeo`/`deleteSeo`) bzw. Ablauf durch.
- Sitemap-/Robots-Änderungen revalidieren `revalidatePath("/sitemap.xml")` und `revalidatePath("/robots.txt")` (Server Actions `handleSaveSitemapConfig`/`handleRevalidateSitemap`).
- KI-Hilfen für Title/Description aus `lib/ai/ai-actions`, nur bei `isAiAvailable()`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
