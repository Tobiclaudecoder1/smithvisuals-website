# Admin: E-Mail Templates

- **Datei:** `app/(admin)/admin/settings/email/templates/page.tsx`
- **URL:** `/admin/settings/email/templates`
- **Verwaltet:** Tabelle `email_templates` (Spalten: `id`, `key`, `label`, `html`, `category`, `description`, `placeholders`, `sort_order`, `updated_at`)
- **Speist öffentliche Seite(n):** Liefert die HTML-Bausteine für alle versendeten System-Mails (Header/Footer-Parts via `getEmailTemplateParts`, vollständige Templates für Kontakt-/Event-/Bestätigungs-Mails).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Alle Templates lesen | `email_templates` | `getAllEmailTemplates` (`lib/email/template-cache.ts`) |
| Template-HTML speichern | `email_templates` (`update html, updated_at WHERE id`) | `saveTemplate` (Server-Action in `page.tsx`, Drizzle-Update) |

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
- Seite ist `noStore()`.
- Nach Speichern wird `revalidateEmailTemplates()` aufgerufen → `revalidateTag("email-templates", "max")`. Damit wird der `unstable_cache`-Eintrag (`getEmailTemplateParts`, `revalidate: 600`) invalidiert, sodass neue Mails die geänderten Templates verwenden.
- Es werden nur bestehende Templates per `id` aktualisiert; keine Anlage/Löschung von Templates über diese Seite.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
