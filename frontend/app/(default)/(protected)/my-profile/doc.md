# Mein Profil (`/my-profile`)

- **Datei:** `app/(default)/(protected)/my-profile/page.tsx`
- **URL:** `/my-profile`
- **Chrome:** Site-Header/Footer (Nav aus `nav_items`, Variante `default`); zusätzlich Auth-Gate aus `(protected)/layout.tsx`
- **Rendering:** `dynamic = "force-dynamic"` (aus `(protected)/layout.tsx`) + Suspense

## Datenquellen
| Was | Tabelle/Quelle | Lese-Funktion (Datei) |
|---|---|---|
| Aktueller User | better-auth Session | `getCurrentUser()` (`lib/admin/require-admin.ts`) |
| Profil | `user_profiles` | `getUserProfile(userId)` (`lib/profile/repository.ts`) |
| Kontakt-Anfragen (per user_id + E-Mail) | `contact_requests` | Inline-Drizzle-Query auf `contactRequests` (`lib/db/client.ts`) |

## Inhalte editieren
- Kein redaktioneller Inhalt: zeigt nutzereigene Daten. Texte sind im Code (`my-profile-tabs`, dieser Seite) hartkodiert.

## Wichtige Felder / Props
- An `MyProfileTabs`: userEmail, profile (`user_profiles`-Zeile), contactRequests (dedupliziert per `request_id`, neueste zuerst).

## Hinweise / Fallen
- Auth-Pflicht via `(protected)/layout.tsx` (`getCurrentUser()` → Redirect `/auth/login`). Seite gibt zusätzlich `null` zurück, wenn kein User.
- Kontakt-Anfragen werden über User-ID UND passende E-Mail gemerged (`dedupeContactRequests`).
- **Autorisierung liegt im Query selbst.** Es gibt kein RLS mehr: Profil wird strikt auf die Session-User-ID gefiltert, Kontakt-Anfragen werden per `user_id` ODER exakt passender E-Mail (`ticketClaimEmail`) gematcht. Wer die Query anfasst, hält den Filter aufrecht.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
