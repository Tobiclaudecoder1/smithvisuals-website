# Admin: QR-Statistik (einzeln)

- **Datei:** `app/(admin)/admin/qr-codes/[id]/analytics/page.tsx`
- **URL:** `/admin/qr-codes/[id]/analytics` (dynamischer Param `id`)
- **Verwaltet:** `qr_codes`, `qr_scans` (nur lesend)
- **Speist öffentliche Seite(n):** Keine — interne Auswertung der von `/q/<slug>` erzeugten Scans.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| QR-Code laden | `qr_codes` | `getQrCodeById` (`lib/qr-codes/repository.ts`) |
| Scans des Codes lesen (limit 100000) | `qr_scans` (`.eq("qr_code_id", id)`) | `getScansForCode` (`lib/qr-codes/repository.ts`) |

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
- `notFound()`, wenn kein Code gefunden.
- Modul-Gate: `qrCodes`. Ist das Modul aus, antwortet die Route mit **404**
  (`notFound()` im Default-Export, vor der `<Suspense>`-Grenze) und der
  Sidebar-Eintrag verschwindet. Schalter unter `/admin/settings/modules`.

## Hinweise / Fallen
- `noStore()` + `await connection()` — dynamisch.
- Darstellung über Client-Komponente `qr-analytics-dashboard.tsx` (`scope="single"`).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
