# Admin: User (Alias-Redirect)

- **Datei:** `app/(admin)/admin/user/page.tsx`
- **URL:** `/admin/user`
- **Verwaltet:** Nichts — reiner Redirect.
- **Speist öffentliche Seite(n):** Keine.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Redirect → `/admin/users` | — | `redirect()` (inline in `page.tsx`) |

## Auth
- Keine eigene Prüfung; nur Layout erzwingt Login. Ziel `/admin/users` self-guarded via `requireAdminAccess()`.

## Hinweise / Fallen
- Reiner Alias auf die Mehrzahl-Route `/admin/users`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
