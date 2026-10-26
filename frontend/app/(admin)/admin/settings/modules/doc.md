# Admin: Module

- **Datei:** `app/(admin)/admin/settings/modules/page.tsx`
- **URL:** `/admin/settings/modules`
- **Verwaltet:** `system_settings` (JSONB-Keys: `modules`, `auth_config`, `maintenance`)
- **Speist öffentliche Seite(n):** Modul-Toggles steuern, welche öffentlichen Features und welche Admin-Sidebar-Sektionen sichtbar sind (`MODULE_SIDEBAR_MAP`); `maintenance` schaltet den Wartungsmodus; `auth_config` aktiviert/deaktiviert die Registrierung.

## Lesen/Schreiben
| Aktion | Tabelle / Key | Funktion/Store (Datei) |
|---|---|---|
| Wartung lesen | `system_settings` / `maintenance` | `getMaintenanceConfig` (`lib/maintenance/maintenance-store.ts`) |
| Wartung speichern | `system_settings` / `maintenance` | `saveMaintenanceConfig` (`lib/maintenance/maintenance-store.ts`) |
| Module lesen | `system_settings` / `modules` | `getModuleConfig` (`lib/modules/module-store.ts`) |
| Module speichern | `system_settings` / `modules` | `saveModuleConfig` (`lib/modules/module-store.ts`) |
| Auth lesen | `system_settings` / `auth_config` | `getAuthConfig` (`lib/auth/auth-store.ts`) |
| Auth speichern | `system_settings` / `auth_config` | `saveAuthConfig` (`lib/auth/auth-store.ts`) |

## Auth
- Die Seite selbst hat keinen eigenen Guard, sie verlässt sich auf `app/(admin)/layout.tsx`.
- Die drei Save-Server-Actions in `page.tsx` rufen jeweils selbst `requireAdminAccess()` — ein Layout guarded keine Server Action.

## Hinweise / Fallen
- Seite ist `noStore()`. Standard-Ziel des Redirects von `/admin/settings`.
- Cache-Invalidierung erfolgt in den Stores selbst (nicht in der Server-Action): `saveModuleConfig`, `saveMaintenanceConfig`, `saveAuthConfig` rufen `revalidatePath("/", "layout")`.
- **Ein Modul wird an genau einer Stelle definiert:** `MODULES` in `lib/modules/types.ts` (Label, Beschreibung, Gruppe, Default, Sidebar-IDs, `requires`). `ModuleConfig`, `DEFAULT_MODULE_CONFIG` und `MODULE_SIDEBAR_MAP` sind daraus abgeleitet; in der UI-Datei steht nur noch Icon und Farbe, mit Fallback.
- **Abhängigkeiten werden erzwungen**, nicht bloß angezeigt: `normalizeModuleConfig()` schaltet transitiv jedes Modul ab, dessen `requires` nicht erfüllt sind — beim Speichern *und beim Lesen*. Der Lesepfad ist der wichtigere: die jsonb-Zeile kann per psql, Import oder Restore in einen Zustand geraten, den die UI nie erzeugt hätte.
- `MODULE_PRESETS` (Website · Website + Shop · Betrieb · Minimal) setzt alle Schalter auf einen Ausgangszustand; gespeichert wird erst mit dem Button.
- Registry-Selbstcheck: `npx tsx lib/modules/__check.ts` (läuft mit `pnpm check lib-selfchecks`) — prüft Zyklenfreiheit, existierende `requires` und gültige Presets.

> Architektur: siehe `frontend/docs/DATA-ARCHITECTURE.md`
