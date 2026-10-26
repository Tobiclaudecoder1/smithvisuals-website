import { getSetting, setSetting } from "@/lib/settings/settings-store";
import { DEFAULT_FOOTER_CONFIG, type FooterConfig } from "./types";

const KEY = "footer_config";

export async function getFooterConfig(): Promise<FooterConfig> {
  try {
    const value = await getSetting<Partial<FooterConfig>>(KEY);
    if (!value) return DEFAULT_FOOTER_CONFIG;
    return { ...DEFAULT_FOOTER_CONFIG, ...value };
  } catch {
    return DEFAULT_FOOTER_CONFIG;
  }
}

export async function saveFooterConfig(
  config: FooterConfig,
): Promise<{ error: string | null }> {
  return setSetting(KEY, config);
}
