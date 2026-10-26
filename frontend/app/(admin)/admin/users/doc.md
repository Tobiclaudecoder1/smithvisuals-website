# Admin: User Management (Übersicht)

- **Datei:** `app/(admin)/admin/users/page.tsx`
- **URL:** `/admin/users`
- **Verwaltet:** better-auth users (Tabelle `auth_user`); Rolle aus `auth_user.role`
- **Speist öffentliche Seite(n):** Keine — reine interne Userverwaltung.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Userliste lesen (max. 500) | `auth_user` (`auth.api.listUsers`) | `listAllManagedUsers` (`lib/admin/users.ts`) |
| Rolle ableiten | `auth_user.role` | `getManagedUserRole` → `extractUserRole` (`lib/admin/require-admin.ts`) |

## Auth
- Self-guard: `requireAdminAccess()` (`lib/admin/require-admin.ts`) — redirect Nicht-Admin → `/`. Das Layout `app/(admin)/layout.tsx` erzwingt dieselbe Rollenprüfung.
- `auth.api.listUsers` verlangt zusätzlich serverseitig eine Admin-Session (better-auth `admin`-Plugin).

## Hinweise / Fallen
- `noStore()` — keine Caches; immer live von der Auth-API.
- Spalte „Last Sign-In" ist immer `-`: better-auth speichert keinen Zeitpunkt der letzten Anmeldung.
- `listAllManagedUsers()` liest eine Seite à 500 Usern, keine Pagination.
- Verlinkt auf `/admin/users/add`, `/admin/users/roles` und `/admin/users/[id]`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
