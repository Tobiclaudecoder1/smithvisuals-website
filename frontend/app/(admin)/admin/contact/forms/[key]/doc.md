# Admin: Contact / Form Template – Bearbeiten

- **Datei:** `app/(admin)/admin/contact/forms/[key]/page.tsx`
- **URL:** `/admin/contact/forms/[key]` (dynamischer Param `key` = Formular-Schlüssel, z. B. `general`)
- **Verwaltet:** `contact_form_templates`
- **Speist öffentliche Seite(n):** das jeweilige Formular unter `/contact?key={key}`.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Template laden | `contact_form_templates` | `select(...).eq("key", normalizedKey).maybeSingle()` in `page.tsx` |
| Speichern | `contact_form_templates` | `ContactTemplateEditor` → `PUT /api/admin/contact/forms/[key]` (`contact-template-editor.tsx`) |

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
- `noStore()`; `notFound()` wenn Key nicht existiert.
- Param `key` wird via `normalizeContactFormKey` normalisiert (`lib/contact/utils`).
- `fields`/`email_settings` werden über `normalizeFields` bzw. `parseEmailSettings` (`lib/contact/utils`) aufbereitet.
- Speichern läuft über API-Route, nicht über Server Action.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
