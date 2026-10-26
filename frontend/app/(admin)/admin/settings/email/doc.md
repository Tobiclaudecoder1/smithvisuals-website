# Admin: E-Mail (SMTP & Benachrichtigungen)

- **Datei:** `app/(admin)/admin/settings/email/page.tsx`
- **URL:** `/admin/settings/email`
- **Verwaltet:** `system_settings` (JSONB-Keys: `smtp`, `email_notifications`)
- **Speist öffentliche Seite(n):** SMTP-Versand für alle System-Mails (Kontaktformulare, Event-Anmeldungen, Test-Mails etc.); globale E-Mail-Benachrichtigungs-Defaults für Kontaktanfragen.

## Lesen/Schreiben
| Aktion | Tabelle / Key | Funktion/Store (Datei) |
|---|---|---|
| SMTP-Config lesen | `system_settings` / `smtp` (Fallback: .env) | `getSmtpConfigFromDb` (`lib/email/smtp.ts`) |
| SMTP-Config speichern | `system_settings` / `smtp` | `saveSmtpConfig` (`lib/email/smtp.ts`) |
| SMTP-Verbindung testen | — (kein DB-Write) | `testSmtpConnection` (`lib/email/smtp.ts`) |
| Test-Mail senden | liest `email_templates` (Template-Parts) | `sendMail` (`lib/email/smtp.ts`) + `getEmailTemplateParts` (`lib/email/template-cache.ts`) + `wrapEmail` (`lib/email/templates.ts`) |
| Globale Mail-Einstellungen lesen | `system_settings` / `email_notifications` | `getGlobalEmailSettings` (`lib/contact/utils.ts`) |
| Globale Mail-Einstellungen speichern | `system_settings` / `email_notifications` | `handleSaveGlobalEmailSettings` (Server-Action in `page.tsx`, Upsert via `setSetting`) |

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
- `smtp`-Value speichert `sender_name` (snake_case) in der DB, im TS-Typ heißt es `senderName`.
- SMTP fällt bei fehlender DB-Config auf `.env` (`SMTP_HOST`, `SMTP_EMAIL`, `SMTP_PASSWORD` …) zurück; Versand nur bei `enabled === true`.
- Keine Cache-Invalidierung der Seite selbst; `email_notifications` wirkt auf Kontakt-Mail-Logik.
- Link zu `/admin/settings/email/templates` für die Template-Bearbeitung.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
