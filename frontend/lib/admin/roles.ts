import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { adminRoles } from "@/lib/db/schema/auth";
import { normalizePermissions, type AdminPermission } from "./permissions";

export const BUILTIN_ADMIN_ROLE = "admin";
export const PUBLIC_USER_ROLE = "user";

export function normalizeRoleKey(value: unknown): string {
  return typeof value === "string"
    ? value.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48)
    : "";
}

export async function listCustomRoles() {
  return db.select().from(adminRoles).orderBy(adminRoles.name);
}

export async function permissionsForRole(role: string): Promise<AdminPermission[]> {
  if (role === BUILTIN_ADMIN_ROLE) return normalizePermissions((await import("./permissions")).ALL_ADMIN_PERMISSIONS);
  if (role === PUBLIC_USER_ROLE) return [];
  const [row] = await db.select({ permissions: adminRoles.permissions }).from(adminRoles)
    .where(eq(adminRoles.key, role)).limit(1);
  return normalizePermissions(row?.permissions);
}
