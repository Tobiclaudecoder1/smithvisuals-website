# Admin: Newsletter

- **Datei:** `app/(admin)/admin/newsletter/page.tsx`
- **URL:** `/admin/newsletter`
- **Verwaltet:** `newsletter_subscribers`, `newsletter_categories`, `newsletter_campaigns`
- **Speist öffentliche Seite(n):** Öffentliche Anmeldung über `app/api/public/newsletter/subscribe/route.ts` → `subscribeNewsletter` schreibt `newsletter_subscribers`. Aktive Kategorien (`listCategories`) für das öffentliche Anmeldeformular.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Abonnenten lesen/filtern + Zähler | `newsletter_subscribers` | `listSubscribers`, `getSubscriberCount` (`lib/newsletter/repository.ts`) via `GET /api/admin/newsletter/subscribers` |
| Abonnent abmelden/löschen | `newsletter_subscribers` | `updateSubscriber`, `deleteSubscriber` via `/api/admin/newsletter/subscribers/[id]` (PATCH/DELETE) |
| Kategorien CRUD | `newsletter_categories` | `listAllCategories`/`createCategory`/`updateCategory`/`deleteCategory` via `/api/admin/newsletter/categories[/[id]]` |
| Kampagnen CRUD | `newsletter_campaigns` | `listCampaigns`/`createCampaign`/`updateCampaign`/`deleteCampaign` via `/api/admin/newsletter/campaigns[/[id]]` |
| Kampagne versenden (`status`, `sent_count`, `sent_at`) | `newsletter_campaigns` + Lesen `newsletter_subscribers` | `POST /api/admin/newsletter/campaigns/[id]/send` |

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
- Modul-Gate: `newsletter`. Ist das Modul aus, antwortet die Route mit **404**
  (`notFound()` im Default-Export, vor der `<Suspense>`-Grenze) und der
  Sidebar-Eintrag verschwindet. Schalter unter `/admin/settings/modules`.

## Hinweise / Fallen
- Seite rendert reine Client-Komponente `components/admin/newsletter/newsletter-panel.tsx`; alle Daten via `fetch` auf `/api/admin/newsletter/*` (kein direkter DB-Zugriff in der Page).
- Modul-Toggle: Routen können bei deaktiviertem Newsletter-Modul gesperrt sein (`getModuleConfig`).
- Re-Aktivierung abgemeldeter Abonnenten statt Duplikat (Upsert-Logik in `subscribeNewsletter`).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
