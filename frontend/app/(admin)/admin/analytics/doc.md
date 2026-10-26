# Admin: Analytics

- **Datei:** `app/(admin)/admin/analytics/page.tsx`
- **URL:** `/admin/analytics`
- **Verwaltet:** `page_view_events`
- **Speist öffentliche Seite(n):** keine. Auswertung der vom öffentlichen Tracking erzeugten Events (Tracking läuft in den Route-Gruppen `(default)`, `(shop)`, `(landing)`).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Events der letzten 90 Tage lesen (route_group=default, max 100k) | `page_view_events` | inline `admin.from("page_view_events").select(...)` (`page.tsx`) |
| Analytics zurücksetzen (Server Action) | `page_view_events` | `resetAnalytics` -> `admin.from("page_view_events").delete()` (`page.tsx`) |
| Aufbereitung im Client | — | `AnalyticsDashboard` (`components/admin/analytics/analytics-dashboard.tsx`), Typ `PageViewEventRow` (`lib/analytics/summary.ts`) |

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
- Modul-Gate: `analytics`. Ist das Modul aus, antwortet die Route mit **404**
  (`notFound()` im Default-Export, vor der `<Suspense>`-Grenze) und der
  Sidebar-Eintrag verschwindet. Schalter unter `/admin/settings/modules`.

## Hinweise / Fallen
- `noStore()` + `connection()` -> dynamisch.
- `resetAnalytics` loescht **alle** Events (`delete().neq("id", <null-uuid>)`) — destruktiv, ohne weitere Bestätigung serverseitig.
- `relationMissing` faengt fehlende Tabelle ab und zeigt Hinweis statt Fehler.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
