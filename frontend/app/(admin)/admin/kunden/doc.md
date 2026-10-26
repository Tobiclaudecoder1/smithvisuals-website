# Admin: Kunden

- **Datei:** `app/(admin)/admin/kunden/page.tsx` (Liste), `app/(admin)/admin/kunden/[id]/page.tsx` (Detail, `new` = anlegen)
- **URL:** `/admin/kunden`, `/admin/kunden/new`, `/admin/kunden/<id>`
- **Verwaltet:** `customers`, `customer_contacts`
- **Speist öffentliche Seite(n):** keine. Kundenstammdaten sind vollständig admin-intern.

## Lesen/Schreiben
| Aktion | Tabelle | Funktion/Store (Datei) |
|---|---|---|
| Liste (Suche über Name/Firma/E-Mail/Ort, max. 500) | `customers` | `listCustomers` (`lib/customers/repository.ts`) |
| Detail inkl. Ansprechpartner | `customers`, `customer_contacts` | `getCustomerById` |
| Anlegen/Ändern | `customers` | `saveCustomerAction` (`lib/customers/admin-actions.ts`) |
| Archivieren/Wiederherstellen | `customers.is_active` | `setCustomerActiveAction` |
| Ansprechpartner anlegen/ändern/löschen | `customer_contacts` | `saveCustomerContactAction`, `deleteCustomerContactAction` |

## Auth
- Seiten: `requireAdminAccess()` über das Admin-Layout, zusätzlich Modul-Gate `getModuleConfig().kunden` → `notFound()`.
- Server Actions: jede startet mit `requireCustomersAdmin()` = `requireAdminAccess()` + Modul-Gate. `pnpm check guards` löst das über den Call-Graph auf.

## Hinweise / Fallen
- **Kein hartes Löschen.** An Kunden hängen später Belege und Aufträge — archivieren setzt nur `is_active = false`. Ansprechpartner sind davon ausgenommen, die dürfen weg.
- Die Suche läuft **serverseitig** über ein GET-Formular. Ein Filter im Browser würde alles jenseits des 500-Zeilen-Limits stillschweigend verstecken.
- `auth_user_id` ist nullable und bleibt vorerst ungenutzt — es ist die vorgesehene Brücke in ein späteres Kundenportal. Portal-Queries filtern später auf `auth_user_id = session.user.id` mit exakter Gleichheit, **nicht** über diese Repository-Funktionen mit einem Extra-Parameter.
- Bei `kind = 'company'` steht der Firmenname in `name`; `company_name` bleibt leer (sonst zwei Wahrheiten). Bei `kind = 'person'` trägt `company_name` die Firmenzugehörigkeit.
- Validierung liegt framework-frei in `lib/customers/admin-validation.ts` und läuft in Formular **und** Server Action. Selbstcheck: `npx tsx lib/customers/__check.ts`.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
