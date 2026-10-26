# Admin: Neue Komponente anlegen

- **Datei:** `app/(admin)/admin/components/new/page.tsx`
- **URL:** `/admin/components/new`
- **Verwaltet:** `components` (Schreiben erst beim Speichern über API-Route; die Seite selbst liest/schreibt keine DB)
- **Speist öffentliche Seite(n):** Indirekt – die neu angelegte (HTML-)Komponente wird über den Page Builder einsetzbar und dann auf öffentlichen Seiten gerendert.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| (Server-Komponente selbst) | – | rendert nur `ComponentEditor` mit leeren Initialwerten (`isCreate`) |
| Speichern (Client → API) | `components` | `ComponentEditor` `fetch(/api/admin/componenten/[slug])` → `POST` schreibt in `.from("components")` (`app/api/admin/componenten/[slug]/route.ts`) |
| Medien (Bilder) | – (Storage) | `fetch(/api/admin/media/list)`, `fetch(/api/admin/media/upload)` |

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
- Statische Server-Komponente ohne eigene DB-Zugriffe; gesamte Logik liegt im Client-`ComponentEditor`.
- Default-HTML-Template wird als Startwert vorgegeben (`initialHtml`).
- Revalidierung erfolgt in der API-Route beim Speichern, nicht hier.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
