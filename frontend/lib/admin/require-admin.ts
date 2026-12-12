import { auth } from "@/lib/auth/auth";
import { installNeedsSetup } from "@/lib/auth/setup-key";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { firstAdminPath, permissionForAdminPath, type AdminPermission } from "./permissions";
import { permissionsForRole } from "./roles";

/** better-auth keeps the role in a plain `role` column on the user row. */
type RoleBearing = { role?: unknown; [key: string]: unknown };

export function extractUserRole(user: RoleBearing | null | undefined) {
  const role = user?.role;
  if (typeof role === "string" && role.trim()) {
    return role.trim().toLowerCase();
  }
  return "user";
}

/**
 * Current signed-in user, or null. Authoritative: goes through better-auth's
 * session lookup (DB read unless the 5-minute cookie cache is warm). Never
 * derive authorization from the proxy's cookie peek instead of this.
 */
export async function getCurrentUser() {
  const session = await auth.api.getSession({
    headers: await headers(),
    // Skip the 5-minute cookie cache: a role change (or a revoked session)
    // must take effect immediately at this chokepoint, not eventually.
    query: { disableCookieCache: true },
  });
  return session?.user ?? null;
}

/**
 * Where to send someone who may not be here. An install with NO administrator
 * at all is not "access denied", it is "not set up yet" — sending that case to
 * the login form is a dead end, because there is no account that could get in.
 * Only the reject path pays for the extra query; a real admin request never
 * reaches it.
 */
async function rejectTarget(fallback: string): Promise<string> {
  return (await installNeedsSetup()) ? "/setup" : fallback;
}

export async function requireAdminAccess(requiredPermission?: AdminPermission) {
  const user = await getCurrentUser();

  if (!user) {
    redirect(await rejectTarget("/auth/login"));
  }

  const role = extractUserRole(user);
  const requestHeaders = await headers();
  const pathname = requestHeaders.get("x-cms-path");
  const permission = requiredPermission ?? (pathname ? permissionForAdminPath(pathname) : "system.full");
  const permissions = await permissionsForRole(role);
  if (pathname === "/admin/forbidden" && permissions.length > 0) return user;
  if (!permissions.includes(permission)) {
    const landing = pathname === "/admin" ? firstAdminPath(permissions) : null;
    if (landing) redirect(landing);
    if (permissions.length > 0) redirect("/admin/forbidden");
    redirect(await rejectTarget("/"));
  }

  return user;
}

/**
 * Shared guard for /api/admin/* route handlers. Returns true only for a
 * signed-in user whose role is "admin" — enforces the ROLE, not just a login.
 * Use: `if (!(await requireAdminApiAuth())) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });`
 */
export async function requireAdminApiAuth(requiredPermission?: AdminPermission): Promise<boolean> {
  const user = await getCurrentUser();
  if (!user) return false;
  const pathname = (await headers()).get("x-cms-path");
  const permission = requiredPermission ?? (pathname ? permissionForAdminPath(pathname) : "system.full");
  return (await permissionsForRole(extractUserRole(user))).includes(permission);
}

/**
 * Like `requireAdminAccess(permission)`, but returns the user or `null` instead
 * of redirecting. For flows that must keep their own return path — the OAuth
 * consent page sends an anonymous visitor to the login WITH `?next=` back to
 * itself, which `requireAdminAccess()` (bare `/auth/login`) would lose.
 * The permission is mandatory: there is no path header to derive it from.
 */
export async function getAdminUserWith(requiredPermission: AdminPermission) {
  const user = await getCurrentUser();
  if (!user) return null;
  const permissions = await permissionsForRole(extractUserRole(user));
  return permissions.includes(requiredPermission) ? user : null;
}
