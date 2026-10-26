# Admin: User Detail

- **Datei:** `app/(admin)/admin/users/[id]/page.tsx`
- **URL:** `/admin/users/[id]` (dynamischer Param `id` = `auth_user.id`)
- **Verwaltet:** better-auth user (`auth_user`) + DB-Tabelle `user_profiles` (nur lesend)
- **Speist öffentliche Seite(n):** Keine — interne Detailansicht.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| User laden | `auth_user` (`auth.api.getUser`) | `getManagedUser` (`lib/admin/users.ts`) |
| Rolle ableiten | `auth_user.role` | `getManagedUserRole` (`lib/admin/users.ts`) |
| Profil lesen | `user_profiles` (Drizzle, `where user_id = <id>`) | `getUserProfile` (`lib/profile/repository.ts`) |

## Auth
- Self-guard: `requireAdminAccess()` — redirect Nicht-Admin → `/`.
- `auth.api.getUser` prüft die Admin-Session zusätzlich serverseitig.
- `notFound()` bei fehlender/ungültiger User-ID.

## Hinweise / Fallen
- `noStore()` — keine Caches.
- „Last Sign-In" ist immer `-` — better-auth speichert das nicht.
- Nur lesend; Bearbeitung der Rolle erfolgt über verlinkte Seite `/admin/users/roles?user=<id>`.
- Darstellung über Client-Komponente `components/admin/user-detail-tabs.tsx`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
