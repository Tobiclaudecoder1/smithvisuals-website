# Admin: Component Editor (Komponenten-Übersicht)

- **Datei:** `app/(admin)/admin/components/page.tsx`
- **URL:** `/admin/components`
- **Verwaltet:** `components` (nur Lesen)
- **Speist öffentliche Seite(n):** Indirekt – die hier gelisteten Komponenten (Registry + HTML-Templates) werden über den Page Builder in Sektionen eingesetzt und auf den öffentlichen Seiten gerendert. Diese Seite selbst ist nur Liste/Navigation.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Komponentenliste laden | `components` | inline Drizzle-Select auf `components` (`lib/db/client`) |
| Fallback bei fehlenden Spalten | `components` | inline `.select("id,key,name,path,created_at")` |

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
- Reine Lese-/Übersichtsseite. Render-Mode (`registry`/`html`) wird aus `render_mode` gelesen oder aus `path` inferiert (`isLegacyDbHtmlPath`, `lib/page-builder/legacy-component-path.ts`).
- `noStore()` – kein Caching. Keine Revalidierung (kein Schreibvorgang).
- Registry wird per `npm run sync:builder-components` in die `components`-Tabelle synchronisiert; "New Component" verlinkt auf `/admin/components/new`, Zeilen auf `/admin/components/[slug]`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
