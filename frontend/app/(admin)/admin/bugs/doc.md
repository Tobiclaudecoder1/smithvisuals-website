# Admin: Bugs / Bugtracker

- **Datei:** `app/(admin)/admin/bugs/page.tsx`
- **URL:** `/admin/bugs`
- **Verwaltet:** `bugs`, `bug_comments`
- **Speist öffentliche Seite(n):** keine. Rein internes Tool.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Bugs laden (letzte 500) | `bugs` | inline `admin.from("bugs").select("*")` (`page.tsx`) |
| Bug anlegen | `bugs` | Server Action `createBug` (`page.tsx`) |
| Bug aktualisieren | `bugs` | Server Action `updateBug` (`page.tsx`) |
| Bug löschen | `bugs` | Server Action `deleteBug` (`page.tsx`) |
| Kommentar anlegen (+ Bug `updated_at`) | `bug_comments`, `bugs` | Server Action `addComment` (`page.tsx`) |
| Kommentare laden | `bug_comments` | Server Action `getComments` (`page.tsx`) |
| UI/Typen | — | `BugTrackerClient` (`components/admin/bugs/bug-tracker-client.tsx`), `BugRow`/`BugCommentRow` (`lib/bugs/types.ts`) |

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
- Modul-Gate: `bugs`. Ist das Modul aus, antwortet die Route mit **404**
  (`notFound()` im Default-Export, vor der `<Suspense>`-Grenze) und der
  Sidebar-Eintrag verschwindet. Schalter unter `/admin/settings/modules`.

## Hinweise / Fallen
- `noStore()` -> dynamisch.
- Alle Schreib-Actions rufen `revalidatePath("/admin/bugs")`.
- Keine Tag-basierte Invalidierung; keine öffentlichen Routen betroffen.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
