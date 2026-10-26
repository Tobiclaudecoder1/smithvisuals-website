# Admin: Page Builder (Übersicht / Seitenverwaltung)

- **Datei:** `app/(admin)/admin/pagebuilder/page.tsx`
- **URL:** `/admin/pagebuilder`
- **Verwaltet:** `pages` (Lesen + Schreiben), `components` (nur Lesen, für Registry-Panel)
- **Speist öffentliche Seite(n):** Standard-Routen `/<slug>` (Builder) und `/services/<slug>` (Service). Status `published`/`draft` steuert Sichtbarkeit; `default_props` werden von den öffentlichen Seiten gerendert.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Seitenliste laden (page_type builder/service) | `pages` | inline Drizzle-Select auf `pages` (`lib/db/client`) (page.tsx) |
| Registry-Panel Komponenten laden | `components` | inline `.from("components").select("id,key,name,path")` (page.tsx) |
| Seite anlegen (createPageAction) | `pages` | Server Action, `.from("pages").insert(...)` |
| Page Props speichern (updatePagePropsAction) | `pages` | Server Action, `.from("pages").update({default_props, default_props_schema})` |
| Seite löschen (deletePageAction) | `pages` | Server Action, `.from("pages").delete().eq("slug")` |
| Status togglen (togglePageStatusAction) | `pages` | Server Action, `.from("pages").update({status})` |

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
- Kein eigenes `requireAdminAccess()` in der Seite. Die Rollenprüfung macht `app/(admin)/layout.tsx` über `requireAdminAccess()` (better-auth) – Nicht-Admins werden nach `/` umgeleitet.

## Hinweise / Fallen
- Jede Schreib-Action ruft `revalidateBuilderRoutes(slug)` (`lib/page-builder/cache.ts`) → invalidiert Builder-/Service-/Admin-/Public-Tags & Pfade.
- Fallback-Abfrage bei fehlenden Spalten `default_props`/`default_props_schema` liest stattdessen `props`/`props_schema`.
- Reservierte Slugs (`lib/page-builder/reserved-slugs.ts`) werden für Builder-Seiten blockiert; Slugs mit `.` sind ungültig.
- Service-Seiten leiten nach Anlage zu `/admin/pagebuilder/props?tab=pages`; Builder-Seiten zum Editor `/admin/pagebuilder/page/<slug>?mode=edit`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
