# Mein Bereich / Dashboard (`/protected`)

- **Datei:** `app/(default)/(protected)/protected/page.tsx`
- **URL:** `/protected`
- **Chrome:** Site-Header/Footer (Nav aus `nav_items`, Variante `default`); Auth-Gate aus `(protected)/layout.tsx`
- **Rendering:** `dynamic = "force-dynamic"` (Layout) + Suspense

## Datenquellen
| Was | Tabelle/Quelle | Lese-Funktion (Datei) |
|---|---|---|
| Session/Rolle | better-auth (`auth_user.role`) | `getCurrentUser()` (`lib/admin/require-admin.ts`) |
| Profil | `user_profiles` | inline (nur User-View) |
| Offene Kontakt-Anfragen | `contact_requests` (status≠closed) | inline `admin.from(...)` (nur User-View) |

## Inhalte editieren
- Kein redaktioneller Inhalt; UI-Texte und Admin-Quicklinks hartkodiert in der Seite.

## Wichtige Felder / Props
- Admin-Sicht: `AdminWelcome` (Name/E-Mail + `ADMIN_QUICK_LINKS`).
- User-Sicht: `UserDashboard` (offene Tickets, Profil-Kurzinfo).

## Hinweise / Fallen
- Rollen-Weiche: `role === "admin"` → Admin-Dashboard-Verweise, sonst Mini-Dashboard.
- Auth-Pflicht via `(protected)/layout.tsx`. Gibt `null` zurück, wenn keine Claims.
- `ADMIN_QUICK_LINKS` sind statische Links nach `/admin/...` (dort dokumentiert ein anderer Agent).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
