import { getSetting, setSetting } from "@/lib/settings/settings-store";
import { DEFAULT_NAVBAR_CONFIG, type NavbarConfig } from "./types";

const KEY = "navbar_config";

export async function getNavbarConfig(): Promise<NavbarConfig> {
  try {
    const value = await getSetting<Partial<NavbarConfig>>(KEY);
    if (!value) return DEFAULT_NAVBAR_CONFIG;
    return { ...DEFAULT_NAVBAR_CONFIG, ...value };
  } catch {
    return DEFAULT_NAVBAR_CONFIG;
  }
}

export async function saveNavbarConfig(
  config: NavbarConfig,
): Promise<{ error: string | null }> {
  return setSetting(KEY, config);
}
