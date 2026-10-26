# Admin: Daten (Backup / Restore)

- **Datei:** `app/(admin)/admin/settings/data/page.tsx` (dünne Server-Actions) +
  `lib/data/backup.ts` (gesamte Logik)
- **URL:** `/admin/settings/data`
- **Verwaltet:** alle 49 Tabellen aus `lib/db/schema` — die Liste wird aus dem
  Drizzle-Schema abgeleitet (`BACKUP_TABLES`), nicht gepflegt. Eine neue Tabelle
  ist automatisch im Backup.
- **Speist öffentliche Seite(n):** keine direkt. Backup/Restore der ganzen DB.

## Was im Backup steckt — und was nicht

Enthalten: alle Schema-Tabellen inklusive `id`, damit Fremdschlüssel beim
Restore auflösen. **Nicht enthalten:**

| Tabelle | Warum |
|---|---|
| `auth_account` | scrypt-Passwort-Hashes + OAuth-Tokens |
| `auth_session` | aktive Session-Tokens |
| `auth_verification` | E-Mail-/Reset-Tokens |

Ein Backup ist eine JSON-Datei, die ein Admin auf seinen Laptop lädt —
Passwort-Hashes gehören dort nicht hinein. `auth_user` ist dagegen enthalten:
13 App-Tabellen haben einen FK darauf, ohne die User-Zeilen ist ein Restore in
eine leere DB unmöglich. **Folge, die die UI auch so ausweist:** ein Restore
bringt Identitäten zurück, aber keine Logins. Nach einem Restore in eine frische
Datenbank: `tsx scripts/create-admin.ts <email> <passwort>`, alle anderen User
brauchen einen Passwort-Reset.

## Lesen/Schreiben
| Aktion | Umfang | Funktion |
|---|---|---|
| Backup (JSON/CSV/SQL) | alle `BACKUP_TABLES` | `exportAll` → `exportBackup()` |
| Einzeltabelle exportieren | eine Tabelle | `exportTable` → `readTableRows()` |
| Backup einspielen | alle Tabellen im Payload | `importAll` → `parseBackup()` + `restoreBackup()` |
| In Tabelle importieren | eine Tabelle | `importData` → `upsertTableRows()` |

- **Restore** = eine Transaktion: `TRUNCATE` aller im Payload enthaltenen
  Tabellen, dann `INSERT` mit Original-IDs in FK-Reihenfolge
  (`OVERRIDING SYSTEM VALUE`, weil ~10 Tabellen `GENERATED ALWAYS AS IDENTITY`
  nutzen), danach werden die Identity-Sequenzen hinter die höchste ID gesetzt.
  Zweimal einspielen ändert nichts. Fehler → alles rollt zurück.
- `auth_user` wird als einzige Tabelle **gemerged** (`ON CONFLICT (id) DO
  UPDATE`), nie geleert: ein `DELETE` würde per Cascade Sessions und Accounts
  löschen und den Admin mitten im Restore ausloggen. Kollidiert eine E-Mail aus
  dem Backup mit einer anderen ID in der DB, bricht der ganze Restore ab.
- **Einzeltabellen-Import** ist ein Upsert über `id` (Merge, kein Löschen) — er
  kann keine Duplikate mehr erzeugen.
- Export liest über `to_jsonb(row)`, nicht über `db.select()`: der Treiber würde
  Timestamps auf Millisekunden runden, Postgres speichert Mikrosekunden.
- Unbekannte Spalten im Payload sind ein harter Fehler (Schema-Mismatch), keine
  stille Auslassung.

## Auth
- Jede Server-Action ruft selbst `requireAdminAccess()` — der Layout-Gate allein
  reicht nicht, Actions sind einzeln erreichbar.
- `resolveExportableTable()` ist der einzige Weg zu einer Tabelle; alles
  außerhalb von `BACKUP_TABLES` (inkl. der drei Credential-Tabellen) ist `null`.

## Regressionstest
`npm run check:data-roundtrip` — prüft Abdeckung, Unerreichbarkeit der
Credential-Tabellen, Export→Restore-Gleichheit (Row-Count + md5-Checksumme pro
Tabelle), Idempotenz, Rollback bei kaputtem Payload und die Sequenzen.
Läuft gegen die Dev-DB und schreibt dabei (TRUNCATE + Restore).

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
