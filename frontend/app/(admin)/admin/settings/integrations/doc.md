# Admin: Integrationen

- **Datei:** `app/(admin)/admin/settings/integrations/page.tsx`
- **URL:** `/admin/settings/integrations`
- **Verwaltet:** `system_settings` (JSONB-Keys: `ai`, `pdf_brand`, `stripe`, `api_config`)
- **Speist öffentliche Seite(n):** KI-Assistent (OpenAI-Aufrufe im Admin/Content), PDF-Branding bei generierten PDFs, Stripe-Zahlungen (Shop/Checkout), API-Schnittstelle für Ergebnisse (`lib/results`).

## Lesen/Schreiben
| Aktion | Tabelle / Key | Funktion/Store (Datei) |
|---|---|---|
| KI-Config lesen | `system_settings` / `ai` | `getAiConfig` (`lib/ai/ai-helper.ts`) |
| KI-Config speichern | `system_settings` / `ai` | `saveAiConfig` (`lib/ai/ai-helper.ts`) |
| PDF-Branding lesen | `system_settings` / `pdf_brand` | `getPdfBrandConfig` (`lib/pdf/config.ts`) |
| PDF-Branding speichern | `system_settings` / `pdf_brand` | `savePdfBrandConfig` (`lib/pdf/config.ts`) |
| Stripe-Config lesen | `system_settings` / `stripe` | `getStripeConfig` (`lib/payments/stripe-store.ts`) |
| Stripe-Config speichern | `system_settings` / `stripe` | `saveStripeConfig` (`lib/payments/stripe-store.ts`) |
| API-Config lesen | `system_settings` / `api_config` | `getApiConfig` (`lib/settings/api-config.ts`) |
| API-Config speichern | `system_settings` / `api_config` | `saveApiConfig` (`lib/settings/api-config.ts`) |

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
- Seite ist `noStore()`.
- Keine der vier Speicher-Actions ruft eine Revalidierung auf (kein `revalidatePath`/`revalidateTag`) — die Configs werden bei Bedarf frisch aus der DB gelesen.
- `ai`-Key speichert `api_key`/`model` (snake_case in DB); KI nur aktiv bei `enabled === true` und gesetztem API-Key.
- Sensible Secrets (OpenAI-Key, Stripe-Keys, API-Tokens) liegen in `system_settings` und werden ueber `getSetting`/`setSetting` gelesen und geschrieben — unverschluesselt, wer DB-Zugriff hat, liest sie im Klartext.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
