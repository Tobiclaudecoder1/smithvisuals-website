# Admin: Navigation — Footer

- **Datei:** `app/(admin)/admin/navigation/footer/page.tsx`
- **URL:** `/admin/navigation/footer`
- **Verwaltet:** `system_settings` (JSONB-Key: `footer_config`)
- **Speist öffentliche Seite(n):** `components/site/site-footer.tsx`, gerendert in `(landing)`/`(default)`-Layout.
- **Vorher:** lag unter `/admin/settings/appearance` („Darstellung").

## Lesen/Schreiben
| Aktion | Tabelle / Key | Funktion/Store (Datei) |
|---|---|---|
| Footer lesen | `system_settings` / `footer_config` | `getFooterConfig` (`lib/footer/footer-store.ts`) |
| Footer speichern | `system_settings` / `footer_config` | `saveFooterConfig` (`lib/footer/footer-store.ts`) |

## Menü-Quelle (`navSource`)
| Wert | Verhalten |
|---|---|
| `header` (Default) | Footer-Sitemap spiegelt das Navbar-Menü — gleicher Raster wie oben. |
| `footer` | Footer-Sitemap nutzt die Menü-Position **Footer-Menü** (`nav_items.scopes = footer_main`). Solange dort kein Eintrag liegt, fällt das Layout auf das Navbar-Menü zurück. |

Die kleine Link-Zeile unten (Impressum, Datenschutz …) kommt unabhängig davon immer aus der
Position **Footer — Rechtliches** (`scopes = footer`).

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
- Seite ist `noStore()`; die Server-Action ruft nach Erfolg `revalidatePath("/", "layout")`.
- Auswertung von `navSource` passiert in `app/(landing)/layout.tsx` und `app/(default)/layout.tsx`,
  nicht in `CduFooter` — die Komponente bekommt nur die fertige Link-Liste.
- UI-Sektion wird aus `components/admin/settings/appearance-settings.tsx` importiert (`FooterSection`).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
