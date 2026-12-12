export type MaintenanceConfig = {
  enabled: boolean;
};

export const DEFAULT_MAINTENANCE_CONFIG: MaintenanceConfig = {
  enabled: false,
};

export const MAINTENANCE_BYPASS_ROLES = ["admin", "super_admin"] as const;

/**
 * Path prefixes that are NEVER intercepted by maintenance mode, so admins can
 * still log in / disable maintenance even when the toggle is on.
 * Static assets and Next internals are already excluded by the matcher in
 * proxy.ts, so we only list app-level prefixes here.
 */
export const MAINTENANCE_ALLOW_PREFIXES = [
  "/maintenance",
  "/admin",
  "/auth",
  "/api",
  // An install with no administrator has nobody who could switch maintenance
  // off, so the bootstrap route must never be swallowed by it.
  "/setup",
  // KI-Clients (MCP/OAuth): die Schnittstelle laeuft im Wartungsmodus weiter,
  // genau wie /api — sonst bricht jede Verbindung, sobald jemand umbaut.
  "/oauth",
  "/.well-known",
] as const;
