import { getSetting, setSetting } from "@/lib/settings/settings-store";
import { DEFAULT_INFO_RAIL_CONFIG, type InfoRailConfig } from "./types";

const KEY = "info_rail_config";

export async function getInfoRailConfig(): Promise<InfoRailConfig> {
  try {
    const value = await getSetting<Partial<InfoRailConfig>>(KEY);
    if (!value) return DEFAULT_INFO_RAIL_CONFIG;

    // Deep-merge nested objects so newly added fields keep their defaults.
    return {
      ...DEFAULT_INFO_RAIL_CONFIG,
      ...value,
      countdown: { ...DEFAULT_INFO_RAIL_CONFIG.countdown, ...(value.countdown ?? {}) },
      style: { ...DEFAULT_INFO_RAIL_CONFIG.style, ...(value.style ?? {}) },
      items: Array.isArray(value.items) ? value.items : DEFAULT_INFO_RAIL_CONFIG.items,
    };
  } catch {
    return DEFAULT_INFO_RAIL_CONFIG;
  }
}

export async function saveInfoRailConfig(
  config: InfoRailConfig,
): Promise<{ error: string | null }> {
  return setSetting(KEY, config);
}
