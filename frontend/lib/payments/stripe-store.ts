import { getSetting, setSetting } from "@/lib/settings/settings-store";
import { DEFAULT_STRIPE_CONFIG, type StripeConfig } from "./types";

const KEY = "stripe";

export async function getStripeConfig(): Promise<StripeConfig> {
  try {
    const value = await getSetting<Partial<StripeConfig>>(KEY);
    if (!value) return DEFAULT_STRIPE_CONFIG;
    return { ...DEFAULT_STRIPE_CONFIG, ...value };
  } catch {
    return DEFAULT_STRIPE_CONFIG;
  }
}

export async function saveStripeConfig(
  config: StripeConfig,
): Promise<{ error: string | null }> {
  return setSetting(KEY, config);
}
