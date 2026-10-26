# Admin: QR-Statistik (gesamt)

- **Datei:** `app/(admin)/admin/qr-codes/analytics/page.tsx`
- **URL:** `/admin/qr-codes/analytics`
- **Verwaltet:** `qr_codes`, `qr_scans` (nur lesend)
- **Speist öffentliche Seite(n):** Keine — gesammelte Auswertung aller `/q/<slug>`-Scans.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Alle Scans lesen (limit 100000) | `qr_scans` | `getAllScans` (`lib/qr-codes/repository.ts`) |
| Alle Codes lesen (Titel-Mapping) | `qr_codes` | `getQrCodes` (`lib/qr-codes/repository.ts`) |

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
- Modul-Gate: `qrCodes`. Ist das Modul aus, antwortet die Route mit **404**
  (`notFound()` im Default-Export, vor der `<Suspense>`-Grenze) und der
  Sidebar-Eintrag verschwindet. Schalter unter `/admin/settings/modules`.

## Hinweise / Fallen
- `noStore()` + `await connection()` — dynamisch.
- Code-Titel werden als `codeTitles`-Map an `qr-analytics-dashboard.tsx` (`scope="global"`) übergeben.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
