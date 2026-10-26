# Admin: Contact / Form Templates (Liste)

- **Datei:** `app/(admin)/admin/contact/forms/page.tsx`
- **URL:** `/admin/contact/forms`
- **Verwaltet:** `contact_form_templates`
- **Speist öffentliche Seite(n):** öffentliche Kontaktformulare unter `/contact?key=...` (Feldschema/Aktivierung).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Templates auflisten | `contact_form_templates` | `select("id,key,name,description,is_active,sort_order,updated_at")` in `page.tsx` |
| Aktiv-Toggle | `contact_form_templates` | `FormToggleButton` → `PATCH /api/admin/contact/forms/[key]` (`components/admin/contact/form-actions.tsx`) |
| Löschen | `contact_form_templates` | `FormDeleteButton` → `DELETE /api/admin/contact/forms/[key]` (`form-actions.tsx`) |
| Export | `contact_form_templates` | `FormExportButton` → `GET /api/admin/contact/forms/[key]` |
| Import | `contact_form_templates` | `FormImportButton` → `PUT /api/admin/contact/forms/[key]` |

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
- `noStore()` → kein Caching der Liste.
- Schreibvorgänge laufen NICHT über Server Actions, sondern über `/api/admin/contact/forms/[key]` (Client-Fetch in den Button-Komponenten).
- `listContactForms()` aus `lib/contact/repository.ts`; Autorisierung via Layout-Guard `requireAdminAccess()`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
