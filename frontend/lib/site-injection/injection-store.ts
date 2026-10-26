import { getSetting, setSetting } from "@/lib/settings/settings-store";
import { DEFAULT_SITE_INJECTION_CONFIG, type SiteInjectionConfig } from "./types";

const KEY = "site_injection";

export async function getSiteInjectionConfig(): Promise<SiteInjectionConfig> {
  try {
    const value = await getSetting<Partial<SiteInjectionConfig>>(KEY);
    if (!value) return DEFAULT_SITE_INJECTION_CONFIG;
    return { ...DEFAULT_SITE_INJECTION_CONFIG, ...value };
  } catch {
    return DEFAULT_SITE_INJECTION_CONFIG;
  }
}

export async function saveSiteInjectionConfig(
  config: SiteInjectionConfig,
): Promise<{ error: string | null }> {
  return setSetting(KEY, config);
}
