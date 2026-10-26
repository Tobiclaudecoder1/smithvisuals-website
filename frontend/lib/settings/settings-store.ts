import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { systemSettings } from "@/lib/db/schema/system-settings";

// system_settings is a key → jsonb bag. Every *-store.ts used to repeat the same
// service-role select/upsert pair against it; this is that pair, once.
//
// AUTHZ: the legacy RLS policy on system_settings was admin-only (ALL, jwt role
// in admin/super_admin) with NO anon/authenticated read policy — every caller
// already went through createAdminClient(), i.e. RLS was bypassed and the real
// gate was requireAdminAccess()/requireAdminApiAuth() in the calling route or
// the (admin) layout. These helpers are equally unguarded on purpose; they must
// only be called from server code that is already admin-gated, or from readers
// of non-secret site config (footer/navbar/cookie/modules/maintenance) which is
// rendered publicly anyway.

/** Read one system_settings row's jsonb value. `null` when the key is unset. */
export async function getSetting<T>(key: string): Promise<T | null> {
  try {
    const [row] = await db
      .select({ value: systemSettings.value })
      .from(systemSettings)
      .where(eq(systemSettings.key, key))
      .limit(1);
    return (row?.value ?? null) as T | null;
  } catch (error) {
    // Every *-store.ts wraps this call in `try { … } catch { return DEFAULTS }`.
    // Logging here (once) is what keeps a DB outage from looking like
    // "config is simply unset" across the whole site.
    console.error(`[settings] read failed for key "${key}"`, error);
    throw error;
  }
}

/** Upsert one system_settings row. Returns the `{ error }` shape callers expect. */
export async function setSetting(
  key: string,
  value: unknown,
): Promise<{ error: string | null }> {
  try {
    await db
      .insert(systemSettings)
      .values({ key, value })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value, updatedAt: new Date() },
      });
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unknown database error" };
  }
}
