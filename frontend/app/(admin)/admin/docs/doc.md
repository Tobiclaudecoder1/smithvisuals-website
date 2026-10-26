# Admin: Dokumentation

- **Datei:** `app/(admin)/admin/docs/page.tsx`
- **URL:** `/admin/docs`
- **Verwaltet:** keine DB-Tabelle / statisch. Der gesamte Inhalt (`DOCS`-Array) ist im Code hartkodiert.
- **Speist öffentliche Seite(n):** keine.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Doku-Sektionen anzeigen | — (statisches `DOCS`-Array im Modul) | `AdminDocsPage` (`page.tsx`) |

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
- Kein DB-Zugriff — die Seite rendert statischen Text aus dem Code.

## Hinweise / Fallen
- Reine Client-Komponente (`"use client"`), keine Datenbank, keine Server Actions, keine Cache-Logik.
- Inhalt aenderbar nur durch Code-Edit des `DOCS`-Arrays.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
