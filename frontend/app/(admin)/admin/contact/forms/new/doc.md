# Admin: Contact / Form Template – Neu

- **Datei:** `app/(admin)/admin/contact/forms/new/page.tsx`
- **URL:** `/admin/contact/forms/new`
- **Verwaltet:** `contact_form_templates` (Anlegen via API)
- **Speist öffentliche Seite(n):** neue Formulare werden unter `/contact?key=...` verfügbar.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Kein Read in der Seite (nur Default-Werte) | – | `page.tsx` |
| Anlegen/Speichern | `contact_form_templates` | `ContactTemplateEditor` (isCreate) → `PUT /api/admin/contact/forms/[key]` (`components/admin/contact/contact-template-editor.tsx`) |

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
- Reine Client-UI mit Default-Feldern (name/email/message); keine DB-Lesezugriffe in der Server-Component.
- Speichern erfolgt über API-Route, nicht über Server Action.
- Default `sort_order=100`, `submit_label="Anfrage senden"`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
