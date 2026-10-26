# Admin: Sicherheit (Rate-Limit / IP-Sperren)

- **Datei:** `app/(admin)/admin/security/page.tsx`
- **URL:** `/admin/security`
- **Verwaltet:** Tabelle `rate_limits` (IP-/Route-basierte Rate-Limit- und Sperr-Einträge)
- **Speist öffentliche Seite(n):** keine Inhalte. Steuert die Rate-Limiting-/IP-Sperr-Logik (`lib/security/rate-limit.ts`), die geschützte Routen/Endpunkte absichert.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Gesperrte IPs laden | `rate_limits` | `GET /api/admin/security/blocked` → `getBlockedIps` (`lib/security/rate-limit.ts`) |
| Letzte Aktivität laden | `rate_limits` | `GET /api/admin/security/activity` (`lib/security/rate-limit.ts`) |
| IP entsperren | `rate_limits` | `POST /api/admin/security/unblock` (`lib/security/rate-limit.ts`) |
| IP sperren (24h) | `rate_limits` | `POST /api/admin/security/block` (`lib/security/rate-limit.ts`) |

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
- `SecurityPanel` ist eine Client-Komponente; Daten werden per `fetch` von den API-Routen geladen, nicht serverseitig.
- "Alle entsperren" feuert für jeden Eintrag einen einzelnen `unblock`-Request parallel ab.
- Keine Cache-Invalidierung; UI lädt nach jeder Aktion `fetchBlocked`/`fetchActivity` neu.
- Schreibend/lesend auf `rate_limits` (Felder u. a. `ip`, `route`, `attempts`, `window_start`, `blocked_until`).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
