import "server-only";

import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { systemSettings } from "@/lib/db/schema";
import { DEFAULT_EMAIL_SETTINGS, type FormEmailSettings } from "./types";
import { parseEmailSettings } from "./utils";

// Server-only: these hit the database. The pure helpers in ./utils stay
// importable from client components — pulling `db` (and with it `pg`) into
// that module drags node-only deps into the browser bundle and breaks the build.

/** Get global email notification settings from system_settings (fallback defaults) */
export async function getGlobalEmailSettings(): Promise<FormEmailSettings> {
  try {
    const [row] = await db
      .select({ value: systemSettings.value })
      .from(systemSettings)
      .where(eq(systemSettings.key, "email_notifications"))
      .limit(1);
    const parsed = parseEmailSettings(row?.value);
    if (parsed) return parsed;
  } catch (error) {
    console.error("[contact] failed to read email_notifications settings:", error);
  }
  return { ...DEFAULT_EMAIL_SETTINGS };
}

/** Resolve effective email settings: form-level merged over global merged over defaults */
export async function resolveEmailSettings(
  formSettings: FormEmailSettings | null,
): Promise<FormEmailSettings> {
  const global = await getGlobalEmailSettings();
  if (!formSettings) return global;
  // Merge form-level over global so missing keys fall back to global/defaults
  return { ...DEFAULT_EMAIL_SETTINGS, ...global, ...formSettings };
}
