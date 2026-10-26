# Admin/Preview: Live-Vorschau einer Komponente (`[slug]`)

- **Datei:** `app/(admin)/preview/component/[slug]/page.tsx`
- **URL:** `/preview/component/[slug]` (dynamischer Param `slug` = component `key`)
- **Verwaltet:** `components` (nur Lesen)
- **Speist öffentliche Seite(n):** Keine – reine Vorschau (wird vom Component-/Prop-Editor via "Open Preview" / iframe genutzt).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Default-Props der Komponente laden | `components` | inline `.from("components").select("default_props").eq("key", slug).maybeSingle()` |
| Fallback ohne DB-Eintrag | – (Registry) | `getDefaultPropsForBuilderComponent(slug)` (`components/pagebuilder/shared/component-registry.tsx`) |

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
- `await connection()` erzwingt dynamisches Rendering (kein statisches Caching/Prerendering).
- Try/catch fällt bei DB-Fehler auf Registry-Defaults zurück.
- Rendert `ComponentPreviewLive` (Client) mit `componentKey` + `initialProps`; Live-Updates laufen client-seitig, kein weiterer DB-Zugriff hier.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
