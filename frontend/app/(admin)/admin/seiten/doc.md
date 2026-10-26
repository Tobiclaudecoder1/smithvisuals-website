# Admin: Seiten (vereinfachte Inhalts-Pflege — Übersicht)

- **Datei:** `app/(admin)/admin/seiten/page.tsx`
- **URL:** `/admin/seiten`
- **Verwaltet:** nichts (nur Lesen) — Karten-Liste aller Seiten aus `pages` (builder/landing/service) + `legal_pages`
- **Speist öffentliche Seite(n):** keine direkt; Einstieg für Redakteure

## Zweck
Haupteinstieg für den User zum Bearbeiten der Website-Inhalte. Ersetzt im
Sidebar-Menü die verschachtelte „Page Builder"-Gruppe (die alten Tools liegen
jetzt unter „Erweitert"). Karte „Bearbeiten" → `/admin/seiten/<slug>`,
Legal-Karten → `/admin/legal`.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Seitenliste laden | `pages` | inline Drizzle-Select auf `pages` (`lib/db/client`) |
| Legal-Seiten laden | `legal_pages` | inline select |
| SEO-Scores (Badge je Karte) | `page_seo` | inline select + `scoreSeo` (`lib/seo/score.ts`) — Badge linkt auf `/admin/seiten/<slug>?tab=seo` |

## Auth
- Admin-Rolle via `app/(admin)/layout.tsx` (`extractUserRole` → redirect).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
