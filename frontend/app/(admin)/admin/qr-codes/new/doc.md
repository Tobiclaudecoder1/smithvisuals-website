# Admin: Neuer QR-Code

- **Datei:** `app/(admin)/admin/qr-codes/new/page.tsx`
- **URL:** `/admin/qr-codes/new`
- **Verwaltet:** `qr_codes` (Insert)
- **Speist öffentliche Seite(n):** Neuer Slug wird unter `/q/<slug>` öffentlich auflösbar (`app/q/[slug]/route.ts`).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| QR-Code anlegen (unique slug, Farben, `error_correction`, `created_by`) | `qr_codes` | `createQrCode` → Server Action `createAction` (inline) |
| Slug-Eindeutigkeit prüfen | `qr_codes` | `isSlugAvailable`/`ensureUniqueSlug` (`lib/qr-codes/repository.ts`) |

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
- Self-guard: `requireAdminAccess()` — Claims liefern `sub` als `created_by`.
- Modul-Gate: `qrCodes`. Ist das Modul aus, antwortet die Route mit **404**
  (`notFound()` im Default-Export, vor der `<Suspense>`-Grenze) und der
  Sidebar-Eintrag verschwindet. Schalter unter `/admin/settings/modules`.

## Hinweise / Fallen
- `created_by` = User-ID aus Claims (`sub`), sonst `null`.
- Cache-Invalidierung: `revalidatePath("/admin/qr-codes")`.
- Editor-Client-Komponente `components/admin/qr-codes/qr-code-editor.tsx` (`mode="create"`).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
