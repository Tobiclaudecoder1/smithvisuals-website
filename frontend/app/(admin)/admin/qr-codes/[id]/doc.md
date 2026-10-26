# Admin: QR-Code bearbeiten

- **Datei:** `app/(admin)/admin/qr-codes/[id]/page.tsx`
- **URL:** `/admin/qr-codes/[id]` (dynamischer Param `id`)
- **Verwaltet:** `qr_codes` (Lesen + Update)
- **Speist öffentliche Seite(n):** Änderungen (z. B. `target_url`, `slug`, `is_active`) wirken sofort auf den öffentlichen Redirect `/q/<slug>`.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| QR-Code laden | `qr_codes` | `getQrCodeById` (`lib/qr-codes/repository.ts`) |
| QR-Code aktualisieren | `qr_codes` | `updateQrCode` → Server Action `updateAction` (inline) |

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
- `noStore()` — kein Caching.
- Slug-Update erzwingt erneut Eindeutigkeit (`ensureUniqueSlug` mit `exceptId`).
- Cache-Invalidierung: `revalidatePath("/admin/qr-codes")` + `revalidatePath("/admin/qr-codes/[id]")`.
- Link zur Einzel-Statistik `/admin/qr-codes/[id]/analytics`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
