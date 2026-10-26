# Admin: Legal (Rechtstexte)

- **Datei:** `app/(admin)/admin/legal/page.tsx`
- **URL:** `/admin/legal`
- **Verwaltet:** `legal_pages`
- **Speist öffentliche Seite(n):** Öffentliche Rechtsseiten `/agb`, `/impressum`, `/datenschutz` u. a. unter `app/(default)/(legal)/...`, die ihren Inhalt über `getLegalPage(key)` / `getAllLegalPages` (`lib/legal/repository.ts`, `unstable_cache`) beziehen.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Alle Legal-Seiten laden (nach `id`) | `legal_pages` | inline `AdminLegalContent` (page.tsx) |
| Legal-Seite speichern (Update nach `key`, setzt `updated_at`) | `legal_pages` | Server Action `saveLegalPage` (page.tsx) |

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
- Cache-Invalidierung über `revalidateLegalPages(key)` (`lib/legal/cache.ts`): Tag `legal:pages` + key-spezifisch `legal:page:<key>`.
- Öffentliche Seiten lesen über `getLegalPage`/`getAllLegalPages` mit `unstable_cache` (`revalidate: false`, nur per Tags invalidiert) — ohne Speichern (Tag-Revalidierung) erscheinen Änderungen nicht.
- `saveLegalPage` aktualisiert nur per `key` (kein Insert); `id`, `key`, `label` sind vom Update ausgenommen.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
