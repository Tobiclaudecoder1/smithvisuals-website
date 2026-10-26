import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getSetting, setSetting } from "@/lib/settings/settings-store";

export type AiConfig = {
  enabled: boolean;
  apiKey: string;
  model: string;
};

export async function getAiConfig(): Promise<AiConfig> {
  try {
    const v = await getSetting<Record<string, unknown>>("ai");

    if (v) {
      return {
        enabled: (v.enabled as boolean) ?? false,
        apiKey: (v.api_key as string) ?? "",
        model: (v.model as string) ?? "gpt-4o-mini",
      };
    }
  } catch {
    // no config
  }

  return { enabled: false, apiKey: "", model: "gpt-4o-mini" };
}

export async function saveAiConfig(
  config: AiConfig,
): Promise<{ error: string | null }> {
  return setSetting("ai", {
    enabled: config.enabled,
    api_key: config.apiKey,
    model: config.model,
  });
}

export type AiGenerateOptions = {
  /** System prompt — sets the AI persona/role */
  system: string;
  /** User prompt — the specific request */
  prompt: string;
  /** Max tokens in response */
  maxTokens?: number;
};

export async function aiGenerate(
  options: AiGenerateOptions,
): Promise<{ text: string; error: string | null }> {
  // Single chokepoint for every AI server action in lib/ai/ai-actions.ts —
  // those are POST endpoints reachable by any signed-in user, and each call
  // spends the site's OpenAI key. Guard here so a new action can't forget it.
  if (!(await requireAdminApiAuth())) {
    return { text: "", error: "Nicht autorisiert." };
  }

  const config = await getAiConfig();

  if (!config.enabled || !config.apiKey) {
    return {
      text: "",
      error: "KI ist nicht konfiguriert. Bitte API Key unter Einstellungen > AI hinterlegen.",
    };
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: "system", content: options.system },
          { role: "user", content: options.prompt },
        ],
        max_tokens: options.maxTokens ?? 500,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const errBody = await response.text();
      return { text: "", error: `OpenAI API Error: ${response.status} — ${errBody.slice(0, 200)}` };
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content?.trim() ?? "";
    return { text, error: null };
  } catch (err) {
    return {
      text: "",
      error: err instanceof Error ? err.message : "Unbekannter KI-Fehler",
    };
  }
}

/** Check if AI is available (non-blocking) */
export async function isAiAvailable(): Promise<boolean> {
  const config = await getAiConfig();
  return config.enabled && !!config.apiKey;
}
