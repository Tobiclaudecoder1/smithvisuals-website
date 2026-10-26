# Admin: Rollen & Berechtigungen

- **Datei:** `app/(admin)/admin/users/roles/page.tsx`
- **URL:** `/admin/users/roles` (optional `?user=<id>` zum Vorselektieren)
- **Verwaltet:** better-auth users (Tabelle `auth_user`); Rolle in `auth_user.role`
- **Speist öffentliche Seite(n):** Keine.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Userliste lesen | `auth_user` (`auth.api.listUsers`) | `listAllManagedUsers` (`lib/admin/users.ts`) |
| Rolle setzen | `auth_user.role` (`auth.api.setRole`) | Server Action `updateRoleAction` (inline) |

## Auth
- Self-guard: `requireAdminAccess()` — in Render-Komponente und Server Action.
- `auth.api.setRole` prüft die Admin-Session zusätzlich serverseitig (403 sonst).

## Hinweise / Fallen
- `roleMatrix` (admin/user-Berechtigungen) ist statisch im Code — keine DB.
- `setRole` schreibt nur die Spalte `role`; ein separates Vorher-Laden des Users entfällt.
- Rollenwechsel greift sofort: `getCurrentUser()` liest mit `disableCookieCache: true`. Nur der Wartungsmodus-Bypass im Proxy kann bis zu 5 Minuten veraltet sein.
- Cache-Invalidierung: `revalidatePath("/admin/users")` + `revalidatePath("/admin/users/roles")`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
