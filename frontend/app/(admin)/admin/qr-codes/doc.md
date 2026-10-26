# Admin: QR-Codes (Übersicht)

- **Datei:** `app/(admin)/admin/qr-codes/page.tsx`
- **URL:** `/admin/qr-codes`
- **Verwaltet:** `qr_codes` (CRUD), `qr_scans` (nur Aggregation/Lesen)
- **Speist öffentliche Seite(n):** Public-Redirect `app/q/[slug]/route.ts` — liest `qr_codes` (`getQrCodeBySlug`), schreibt `qr_scans` (`recordScan`) und leitet auf `target_url` weiter.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Liste + Scan-Statistik lesen | `qr_codes` + `qr_scans` | `getQrCodesWithStats` (`lib/qr-codes/repository.ts`) |
| QR-Code löschen | `qr_codes` | `deleteQrCode` → Server Action `deleteAction` (inline) |
| Aktiv-Toggle (`is_active`) | `qr_codes` | `updateQrCode` → Server Action `toggleAction` (inline) |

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
- `noStore()` + `await connection()` — dynamisch, kein Caching.
- Cache-Invalidierung: Server Actions rufen `revalidatePath("/admin/qr-codes")`.
- Darstellung über Client-Komponente `components/admin/qr-codes/qr-codes-list-client.tsx`; `origin = SITE_URL`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
