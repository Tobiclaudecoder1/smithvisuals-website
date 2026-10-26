import { revalidatePath } from "next/cache";
import { getSetting, setSetting } from "@/lib/settings/settings-store";
import { DEFAULT_MAINTENANCE_CONFIG, type MaintenanceConfig } from "./types";

const SETTINGS_KEY = "maintenance";

// The proxy reads this on (almost) every request — page navigations *and* many
// assets. A raw query per request is a needless DB roundtrip.
// `unstable_cache` is not available in the proxy/middleware runtime, so we use a
// short module-level TTL instead. `saveMaintenanceConfig` resets the memo
// directly, so admin toggles take effect immediately in-process; the TTL only
// bounds staleness for out-of-band DB edits.
const CACHE_TTL_MS = 30_000;
let cached: { value: MaintenanceConfig; expires: number } | null = null;

export async function getMaintenanceConfig(): Promise<MaintenanceConfig> {
  if (cached && cached.expires > Date.now()) return cached.value;

  let raw: Partial<MaintenanceConfig> | null;
  try {
    raw = await getSetting<Partial<MaintenanceConfig>>(SETTINGS_KEY);
  } catch {
    // Do not memoise a failure — a DB blip should not pin the site to defaults
    // for the whole TTL.
    return DEFAULT_MAINTENANCE_CONFIG;
  }

  const value: MaintenanceConfig = raw
    ? { ...DEFAULT_MAINTENANCE_CONFIG, ...raw }
    : DEFAULT_MAINTENANCE_CONFIG;

  cached = { value, expires: Date.now() + CACHE_TTL_MS };
  return value;
}

export async function saveMaintenanceConfig(
  config: MaintenanceConfig,
): Promise<{ error: string | null }> {
  const result = await setSetting(SETTINGS_KEY, config);
  if (result.error) return result;

  // Keep the in-process memo in sync so the toggle is reflected at once.
  cached = {
    value: { ...DEFAULT_MAINTENANCE_CONFIG, ...config },
    expires: Date.now() + CACHE_TTL_MS,
  };
  revalidatePath("/", "layout");
  return { error: null };
}
