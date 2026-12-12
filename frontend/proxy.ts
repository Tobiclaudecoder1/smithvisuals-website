import { updateSession } from "@/lib/auth/proxy";
import { lookupRedirect } from "@/lib/redirects/lookup";
import { NextResponse, type NextRequest } from "next/server";
import {
  SECONDARY_LOCALES,
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
} from "@/lib/i18n/config";

// Non-German locales get a URL prefix (/en, /tr, …) so each language has its own
// crawlable, shareable URL. German keeps the bare root URLs — existing live URLs
// and their SEO stay exactly as before. See docs/i18n.md.
const PREFIXED = SECONDARY_LOCALES as readonly string[];
const LOCALE_HEADER = "x-next-locale";

// Areas that must never get a locale prefix (internal / non-page).
// `/oauth` und `/.well-known`: OAuth-Zustimmung und Discovery fuer KI-Clients —
// ein Locale-Redirect dorthin wuerde die Discovery-URL fuer den Client brechen.
const SKIP_PREFIXES = ["/api", "/admin", "/auth", "/login", "/preview", "/maintenance", "/setup", "/oauth", "/.well-known"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const seg = pathname.split("/")[1];
  const isPrefixed = PREFIXED.includes(seg);
  const bare = isPrefixed ? pathname.slice(seg.length + 1) || "/" : pathname;

  // 1) Internal areas: strip any accidental prefix, otherwise run auth as usual.
  if (SKIP_PREFIXES.some((p) => bare === p || bare.startsWith(`${p}/`))) {
    if (isPrefixed) {
      const url = request.nextUrl.clone();
      url.pathname = bare;
      return NextResponse.redirect(url);
    }
    return updateSession(request);
  }

  // 1b) DB-gepflegte Weiterleitungen (/admin/redirects). Exakter Pfad-Match,
  //     genau eine Auflösung pro Request, Query wird ans Ziel angehängt.
  const redirect = await lookupRedirect(pathname, request.nextUrl.search);
  if (redirect) {
    return NextResponse.redirect(
      new URL(redirect.destination, request.nextUrl),
      redirect.statusCode,
    );
  }

  // 2) Bare URL + a non-German preference cookie → redirect to the prefixed
  //    canonical URL. Bots have no cookie, so they stay on the German root.
  if (!isPrefixed) {
    const cookieLoc = request.cookies.get(LOCALE_COOKIE)?.value;
    if (cookieLoc && cookieLoc !== DEFAULT_LOCALE && PREFIXED.includes(cookieLoc)) {
      const url = request.nextUrl.clone();
      url.pathname = `/${cookieLoc}${pathname === "/" ? "" : pathname}`;
      return NextResponse.redirect(url);
    }
    // German (or no preference) → unchanged behaviour (auth + maintenance).
    return updateSession(request);
  }

  // 3) Prefixed locale (e.g. /tr/programm). Run the session /
  //    auth & maintenance checks first; if it produced its own redirect/rewrite
  //    (login or maintenance), honor it. Otherwise rewrite to the bare route and
  //    tell the app which locale to render via a request header, carrying over
  //    the refreshed auth cookies.
  const authRes = await updateSession(request);
  if (authRes.headers.get("location") || authRes.headers.get("x-middleware-rewrite")) {
    return authRes;
  }

  const url = request.nextUrl.clone();
  url.pathname = bare;
  const headers = new Headers(request.headers);
  headers.set(LOCALE_HEADER, seg);

  const res = NextResponse.rewrite(url, { request: { headers } });
  for (const cookie of authRes.cookies.getAll()) {
    res.cookies.set(cookie);
  }
  res.cookies.set(LOCALE_COOKIE, seg, {
    path: "/",
    maxAge: LOCALE_COOKIE_MAX_AGE,
    sameSite: "lax",
  });
  return res;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images - .svg, .png, .jpg, .jpeg, .gif, .webp
     * Feel free to modify this pattern to include more paths.
     */
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
