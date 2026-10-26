import { getSetting, setSetting } from "@/lib/settings/settings-store";
import { DEFAULT_COOKIE_BANNER_CONFIG, type CookieBannerConfig } from "./types";

const KEY = "cookie_banner";

export async function getCookieBannerConfig(): Promise<CookieBannerConfig> {
  try {
    const value = await getSetting<Partial<CookieBannerConfig>>(KEY);
    if (!value) return DEFAULT_COOKIE_BANNER_CONFIG;
    return { ...DEFAULT_COOKIE_BANNER_CONFIG, ...value };
  } catch {
    return DEFAULT_COOKIE_BANNER_CONFIG;
  }
}

export async function saveCookieBannerConfig(
  config: CookieBannerConfig,
): Promise<{ error: string | null }> {
  return setSetting(KEY, config);
}
