import { NextResponse, type NextRequest } from "next/server";
import { getCookieCache, getSessionCookie } from "better-auth/cookies";
import { getMaintenanceConfig } from "../maintenance/maintenance-store";
import { installNeedsSetup } from "../auth/setup-key";
import { MAINTENANCE_ALLOW_PREFIXES, MAINTENANCE_BYPASS_ROLES } from "../maintenance/types";

function isAbortError(error: unknown): boolean {
  if (!error || typeof error !== "object") {
    return false;
  }

  const name = "name" in error ? String(error.name) : "";
  const code = "code" in error ? String(error.code) : "";
  return name === "AbortError" || code === "ABORT_ERR" || code === "20";
}

/**
 * Cheap, DB-free session read for the proxy: decodes better-auth's signed
 * session-data cookie (HMAC-verified with BETTER_AUTH_SECRET, no adapter call).
 *
 * SECURITY: this is a *hint*, not an authorization decision. It can be up to
 * `session.cookieCache.maxAge` (5 min) stale after a role change, and it only
 * proves the cookie was signed by us — not that the session row still exists.
 * The real gates are `requireAdminAccess()` in the admin/protected layouts and
 * `requireAdminApiAuth()` in every /api/admin route, both of which re-read
 * through better-auth. Use this only to redirect anonymous traffic to login and
 * to decide the maintenance bypass.
 */
async function readCachedSession(request: NextRequest) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) return null;

  try {
    return await getCookieCache(request, { secret });
  } catch (error) {
    if (isAbortError(error)) return null;
    console.error("Session cookie read failed in proxy:", error);
    return null;
  }
}

export async function updateSession(request: NextRequest) {
  // better-auth refreshes its cookies on /api/auth/* responses, so the proxy
  // has no cookie plumbing to do — it only reads.
  const forwardedHeaders = new Headers(request.headers);
  forwardedHeaders.set("x-cms-path", request.nextUrl.pathname);
  const response = NextResponse.next({ request: { headers: forwardedHeaders } });

  const cached = await readCachedSession(request);
  // The cache cookie expires after cookieCache.maxAge while the session cookie
  // lives on, so "cache missing" does not mean "signed out" — fall back to the
  // session cookie's mere presence for the redirect decision.
  const maybeSignedIn = cached !== null || getSessionCookie(request) !== null;

  const pathname = request.nextUrl.pathname;
  const isProtectedPath =
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/protected" ||
    pathname.startsWith("/protected/") ||
    pathname === "/preview" ||
    pathname.startsWith("/preview/");

  if (isProtectedPath && !maybeSignedIn) {
    const url = request.nextUrl.clone();
    // An install without any administrator has no account to log in WITH, so
    // /admin must land on the setup flow instead of a login form nobody can
    // satisfy. Same decision as `requireAdminAccess()` makes one layer down —
    // it is repeated here only because this redirect fires first. The DB read
    // costs nothing in the normal case: it runs solely for anonymous hits on a
    // protected path.
    url.pathname = (await installNeedsSetup()) ? "/setup" : "/auth/login";
    return NextResponse.redirect(url);
  }

  // Maintenance mode --------------------------------------------------------
  // Read the toggle from system_settings and rewrite non-admin, non-auth
  // requests to /maintenance. Admins/super_admins bypass.
  const isMaintenanceAllowedPath = MAINTENANCE_ALLOW_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (!isMaintenanceAllowedPath) {
    try {
      const { enabled } = await getMaintenanceConfig();

      if (enabled) {
        const userRole = cached?.user?.role ?? null;
        const isBypassRole =
          userRole !== null &&
          (MAINTENANCE_BYPASS_ROLES as readonly string[]).includes(userRole);

        if (!isBypassRole) {
          const rewriteUrl = request.nextUrl.clone();
          rewriteUrl.pathname = "/maintenance";
          rewriteUrl.search = "";
          return NextResponse.rewrite(rewriteUrl);
        }
      }
    } catch (error) {
      console.error("Maintenance check failed in proxy:", error);
      // Fail open — never strand the site if the maintenance lookup fails.
    }
  }

  return response;
}
