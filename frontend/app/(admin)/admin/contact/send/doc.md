# Admin: Contact / Nachricht senden

- **Datei:** `app/(admin)/admin/contact/send/page.tsx`
- **URL:** `/admin/contact/send`
- **Verwaltet:** liest `contact_form_templates`, `invite_keys`, `booking_numbers`, `services`; schreibt (via API) `admin_message_refs`, `admin_sent_messages`
- **Speist öffentliche Seite(n):** keine Seite – versendet eine individuelle E-Mail an einen Empfänger (SMTP).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Aktive Templates | `contact_form_templates` | `select("id,key,name").eq("is_active",true)` in `page.tsx` |
| Aktive Invite-Keys | `invite_keys` | `select(...).eq("is_active",true).limit(100)` in `page.tsx` |
| Unbenutzte Booking-Codes | `booking_numbers` | `select(...).eq("is_used",false).limit(100)` in `page.tsx` |
| Aktive Services | `services` | `select("id,name,slug").eq("is_active",true)` in `page.tsx` |
| E-Mail senden + Logging | `admin_message_refs`, `admin_sent_messages` | `SendMessageForm` → `POST /api/admin/messages/send` (`app/api/admin/messages/send/route.ts`, `insert`) |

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
- Versand über SMTP: `getSmtpConfigFromDb`/`sendMail` (`lib/email/smtp`), `wrapEmail`/`getEmailTemplateParts` (`lib/email/templates`, `lib/email/template-cache`).
- Page-Component ist `async` ohne `noStore()`; Daten können gecacht werden.
- Direkte Drizzle-Reads (`db.select`); UI: `components/admin/contact/send-message-form`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
