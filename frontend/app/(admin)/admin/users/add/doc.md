# Admin: User hinzufügen

- **Datei:** `app/(admin)/admin/users/add/page.tsx`
- **URL:** `/admin/users/add`
- **Verwaltet:** better-auth users (Tabelle `auth_user`); Rolle in `auth_user.role`
- **Speist öffentliche Seite(n):** Keine.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| User anlegen (inkl. Rolle) | `auth_user` (`auth.api.createUser`) | Server Action `createUserAction` (inline in `page.tsx`) |
| `email_verified` auf `true` setzen | `auth_user` (Drizzle-`update`) | Server Action `createUserAction` |

## Auth
- Self-guard: `requireAdminAccess()` — sowohl in der Render-Komponente als auch in der Server Action.
- `auth.api.createUser` prüft die Admin-Session zusätzlich serverseitig.

## Hinweise / Fallen
- Rolle wird auf `"admin"` oder `"user"` normalisiert (Default `user`).
- better-auth verlangt ein `name`-Feld; das Formular hat keins, daher wird die E-Mail-Adresse eingetragen.
- `email_confirm` gibt es nicht mehr — stattdessen wird `auth_user.email_verified` direkt gesetzt (gleiches Verhalten wie vorher).
- Cache-Invalidierung: `revalidatePath("/admin/users")` und `revalidatePath("/admin/users/roles")`.
- Bei Erfolg redirect `/admin/users?created=1`; Fehler über `?error=` Query.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
