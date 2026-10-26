# Admin: Navigation — Menüpunkte

- **Datei:** `app/(admin)/admin/navigation/page.tsx`
- **URL:** `/admin/navigation`
- **Verwaltet:** `nav_items` (inkl. `scopes`, `parent_id`, `sort_order`). Liest zusätzlich `pages` (nur für Href-Vorschläge).
- **Speist öffentliche Seite(n):** Navbar/Menüs/Footer je Menü-Position (`landing`, `default`, `shop`, `admin`, `footer_main`, `footer`) über `getNavItems(scope)` (`lib/nav/nav-store.ts`), genutzt u. a. von `components/site/site-footer.tsx` und Menü-Builder (`lib/menu/services-menu.ts`).

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Nav-Items laden (nach `sort_order`) | `nav_items` | inline `AdminNavigationContent` (page.tsx) |
| Sort-Order normalisieren (Update) | `nav_items` | `normalizeAllSiblingOrders` / `persistSiblingOrder` (page.tsx) |
| Href-Vorschläge laden | `pages` | inline (page.tsx) — nur lesend |
| Nav-Item anlegen/aktualisieren (inkl. `scopes`, `parent_id`, Zyklus-Check) | `nav_items` | Server Action `saveNavItem` (page.tsx) |
| Aktiv-Status umschalten | `nav_items` | Server Action `toggleNavItemActive` (page.tsx) |
| Nav-Item löschen | `nav_items` | Server Action `deleteNavItem` (page.tsx) |
| Drag-&-Drop-Reihenfolge / Parent ändern | `nav_items` | Server Action `reorderNavItems` (page.tsx) |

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
- Ruft **selbst** `requireAdminAccess()` aus `lib/admin/require-admin.ts` auf (Rolle `admin` erforderlich; Nicht-Admin ⇒ `/`, Nicht-eingeloggt ⇒ `/auth/login`). Zusaetzlich zum Rollen-Guard des Layouts.

## Hinweise / Fallen
- Cache-Invalidierung über `revalidateNavRoutes()` (`lib/page-builder/cache`). Hinweis: Der öffentliche Nav-Store cached zusätzlich pro Scope/Locale via `unstable_cache` mit Tags `nav:items` / `nav:<scope>` (`revalidate: 300`).
- Sort-Order-Logik: Beim Laden wird bei Bedarf normalisiert (`needsNormalization` → `normalizeAllSiblingOrders`); Saves nutzen temporäre Sort-Werte, um Unique-/Kollisionsprobleme zu vermeiden.
- Validierung: `key` Pflicht (ohne Leerzeichen), `label` Pflicht, mindestens ein Scope; Parent-Zyklen werden via `hasParentCycle` verhindert; ein Item kann nicht sein eigener Parent sein.
- `scopes` wird im Formular als kommaseparierter String übergeben und serverseitig in ein Array gesplittet.

## Menü-Positionen (Scopes)
| Scope | Anzeige im Admin | Wirkung |
|---|---|---|
| `landing` | Navbar (Startseite) | Header-Menü im `(landing)`-Layout |
| `default` | Navbar (Unterseiten) | Header-Menü im `(default)`-Layout |
| `footer_main` | Footer-Menü | Sitemap-Spalten im Footer — nur aktiv, wenn `footer_config.navSource = "footer"` (Navigation → Footer). Leer ⇒ Fallback auf das Navbar-Menü. |
| `footer` | Footer — Rechtliches | Kleine Link-Zeile unten im Footer |
| `admin` | Admin-Sidebar | DB-getriebene Admin-Links |

## Schwester-Seiten
- `/admin/navigation/navbar` — Info-Leiste + Navbar-Logo (`info_rail_config`, `navbar_config`)
- `/admin/navigation/footer` — Footer-Konfiguration inkl. Menü-Quelle (`footer_config`)
- `/admin/categories` — Seitenkategorien

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
