# Admin: Komponente bearbeiten (`[slug]`)

- **Datei:** `app/(admin)/admin/components/[slug]/page.tsx`
- **URL:** `/admin/components/[slug]` (dynamischer Param `slug` = component `key`)
- **Verwaltet:** `components` (Lesen + Schreiben)
- **Speist öffentliche Seite(n):** Indirekt – `components.default_props` der Komponente werden überall genutzt, wo die Komponente über den Page Builder eingesetzt ist (öffentliche Seiten + Landing).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Komponente laden | `components` | inline `.from("components").select("id,key,name,path,default_props,props_schema,updated_at").eq("key", key).maybeSingle()` |
| Default-Props speichern (handleSave) | `components` | Server Action: `.from("components").update({default_props}).eq("key", itemKey)` |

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
- `notFound()` bei DB-Fehler oder wenn kein Datensatz mit dem `key` existiert (`slug` wird via `normalizeBuilderSlug` zum Key normalisiert).
- Schema kommt aus `resolveComponentSchema(key, props_schema, default_props)`: Code (`lib/site/schemas/components.ts`) schlaegt DB-Spalte, sonst Inferenz. Danach noch `patchSchemaFromValues`. Ein hier sichtbares Feld aendern heisst also: das Code-Schema aendern, nicht die Spalte.
- Speichern ruft `revalidateBuilderRoutes()` (ohne Slug → globale Builder/Component-Tags). Editiert hier nur `default_props` (DE-Basis); EN/`default_props_en` läuft über den Prop Manager.
- `noStore()` – dynamisch, kein Caching.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
