import { getSetting, setSetting } from "@/lib/settings/settings-store";

export type ApiConfig = {
  enabled: boolean;
  api_key: string;
  api_token: string;
  endpoints: {
    events: boolean;
  };
  notes: string;
};

export const DEFAULT_API_CONFIG: ApiConfig = {
  enabled: false,
  api_key: "",
  api_token: "",
  endpoints: { events: false },
  notes: "API-Schnittstelle vorbereitet aber deaktiviert.",
};

export async function getApiConfig(): Promise<ApiConfig> {
  try {
    const value = await getSetting<Partial<ApiConfig>>("api_config");
    if (!value) return DEFAULT_API_CONFIG;
    return { ...DEFAULT_API_CONFIG, ...value };
  } catch {
    return DEFAULT_API_CONFIG;
  }
}

export async function saveApiConfig(
  config: ApiConfig,
): Promise<{ error: string | null }> {
  return setSetting("api_config", config);
}
