import { db } from "@/lib/db/client";
import { systemSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type AuthConfig = {
  registrationDisabled: boolean;
};

const DEFAULT_AUTH_CONFIG: AuthConfig = {
  registrationDisabled: false,
};

const SETTINGS_KEY = "auth_config";

export async function getAuthConfig(): Promise<AuthConfig> {
  const [row] = await db
    .select({ value: systemSettings.value })
    .from(systemSettings)
    .where(eq(systemSettings.key, SETTINGS_KEY))
    .limit(1);

  if (!row?.value) return DEFAULT_AUTH_CONFIG;

  return {
    ...DEFAULT_AUTH_CONFIG,
    ...(row.value as Partial<AuthConfig>),
  };
}

export async function saveAuthConfig(
  config: AuthConfig,
): Promise<{ error: string | null }> {
  try {
    await db
      .insert(systemSettings)
      .values({ key: SETTINGS_KEY, value: config, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value: config, updatedAt: new Date() },
      });
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Unknown error" };
  }

  revalidatePath("/", "layout");
  return { error: null };
}
