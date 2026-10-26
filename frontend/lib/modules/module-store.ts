import { revalidatePath } from "next/cache";
import { getSetting, setSetting } from "@/lib/settings/settings-store";
import { DEFAULT_MODULE_CONFIG, normalizeModuleConfig, type ModuleConfig } from "./types";

const KEY = "modules";

export async function getModuleConfig(): Promise<ModuleConfig> {
  try {
    const value = await getSetting<Partial<ModuleConfig>>(KEY);
    if (!value) return DEFAULT_MODULE_CONFIG;
    // Normalisieren auch beim Lesen: die Zeile ist jsonb und kann per psql,
    // Import oder Restore ein Modul aktiv zeigen, dessen Unterbau aus ist.
    return normalizeModuleConfig({ ...DEFAULT_MODULE_CONFIG, ...value } as ModuleConfig);
  } catch (err) {
    // Falling back to "everything on" is the safe default for a read failure,
    // but swallowing the cause made a broken settings row look like a config
    // choice. Log it.
    console.error("[module-store] getModuleConfig failed, using defaults:", err);
    return DEFAULT_MODULE_CONFIG;
  }
}

export async function saveModuleConfig(
  config: ModuleConfig,
): Promise<{ error: string | null }> {
  const result = await setSetting(KEY, normalizeModuleConfig(config));
  if (result.error) return result;

  // Revalidate all pages so layouts pick up the new module config
  revalidatePath("/", "layout");

  return { error: null };
}
