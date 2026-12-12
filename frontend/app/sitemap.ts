import type { MetadataRoute } from "next";
import { getProjekte } from "@/lib/site/projekte";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pageSeo, pages } from "@/lib/db/schema/pages";
import { blogPosts } from "@/lib/db/schema/blog";
import { quizzes } from "@/lib/db/schema/quiz";
import { events } from "@/lib/db/schema/events";
import { getSitemapConfig } from "@/lib/seo/sitemap-config";
import { getModuleConfig } from "@/lib/modules/module-store";
import { LOCALES, DEFAULT_LOCALE, IS_MULTILINGUAL, LOCALE_HTML_LANG } from "@/lib/i18n/config";
import { resolveSiteUrl } from "@/lib/site-url";

type ChangeFreq = NonNullable<MetadataRoute.Sitemap[number]["changeFrequency"]>;

/**
 * DB-Lesungen im Sitemap duerfen nichts abreissen.
 *
 * `/sitemap.xml` und `/robots.txt` sind die einzigen STATISCH vorgerenderten
 * Routen, die die Datenbank lesen. Ein Wurf hier ist deshalb kein 500 auf einer
 * Seite, sondern das Ende des `next build`:
 *   "Export encountered an error on /sitemap.xml/route, exiting the build".
 * Beim Bauen des Docker-Images gibt es per Definition keine Datenbank — das
 * machte das Image unbaubar. Zur Laufzeit ist es dieselbe Falle in klein: ein
 * DB-Aussetzer haette die Sitemap mit 500 beantwortet statt mit den kuratierten
 * statischen Routen, die auch ohne Datenbank stimmen.
 */
async function safeRows<T>(label: string, run: () => Promise<T[]>): Promise<T[]> {
  try {
    return await run();
  } catch (err) {
    console.error(`[sitemap] ${label} nicht lesbar, wird uebersprungen:`, err);
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // BASE_URL im Request, nicht auf Modulebene — sonst backt `next build` die
  // Domain als fertige Datei ins Image (.next/server/app/sitemap.xml.body) und
  // jede Instanz aus demselben Image liefert dieselbe fremde Domain aus.
  const [config, modules, BASE_URL] = await Promise.all([
    getSitemapConfig(),
    getModuleConfig(),
    resolveSiteUrl(),
  ]);
  const entries: MetadataRoute.Sitemap = [];

  // ── noIndex / excluded paths (resolved up front so every push respects them) ──
  const noIndexRoutes = await safeRows("noIndex-Routen", () =>
    db.select({ route: pageSeo.route }).from(pageSeo).where(eq(pageSeo.noIndex, true)),
  );
  const excludeSet = new Set<string>([
    ...noIndexRoutes.map((r) => r.route),
    ...config.excludePaths,
    // Deaktivierte Module antworten mit 404 — nicht in die Sitemap.
    ...(modules.blog ? [] : ["/blog"]),
    ...(modules.quiz ? [] : ["/quiz"]),
  ]);

  // Dedupe by pathname: curated static routes win over the dynamic page sweep
  // (e.g. /about-me, /bilanz are both a static entry AND a published builder page).
  const seen = new Set<string>();
  // hreflang alternates for an entry: the default locale on the bare URL, other
  // locales on their /<locale> prefix (served via proxy.ts). Only one locale
  // served → no alternates at all; a lone self-referencing hreflang says nothing.
  const languagesFor = (path: string): Record<string, string> | undefined => {
    if (!IS_MULTILINGUAL) return undefined;
    const tail = path === "/" ? "" : path;
    return Object.fromEntries(
      LOCALES.map((l) => [
        LOCALE_HTML_LANG[l],
        `${BASE_URL}${l === DEFAULT_LOCALE ? "" : `/${l}`}${tail}`,
      ]),
    );
  };

  const push = (
    path: string,
    priority: number,
    changeFrequency: ChangeFreq,
    lastModified: Date = new Date(),
  ) => {
    if (seen.has(path) || excludeSet.has(path)) return;
    seen.add(path);
    entries.push({
      url: `${BASE_URL}${path}`,
      lastModified,
      changeFrequency,
      priority,
      ...(IS_MULTILINGUAL ? { alternates: { languages: languagesFor(path) } } : {}),
    });
  };

  // ── Curated public routes ─────────────────────────────────────────────────
  const staticRoutes: Array<{ path: string; priority: number; changeFrequency: ChangeFreq }> = [
    { path: "/", priority: 1.0, changeFrequency: "weekly" },
    { path: "/leistungen", priority: 0.9, changeFrequency: "monthly" },
    { path: "/projekte", priority: 0.9, changeFrequency: "weekly" },
    { path: "/events", priority: 0.8, changeFrequency: "monthly" },
    { path: "/ueber-mich", priority: 0.7, changeFrequency: "monthly" },
    { path: "/faq", priority: 0.6, changeFrequency: "monthly" },
    { path: "/kontakt", priority: 0.8, changeFrequency: "yearly" },
    { path: "/impressum", priority: 0.2, changeFrequency: "yearly" },
    { path: "/datenschutz", priority: 0.2, changeFrequency: "yearly" },
    { path: "/agb", priority: 0.2, changeFrequency: "yearly" },
  ];
  for (const r of staticRoutes) push(r.path, r.priority, r.changeFrequency);

  // ── Projektseiten aus der Seite „projekte" ────────────────────────────────
  const projekte = await getProjekte().catch((error: unknown) => {
    console.error("[sitemap] Projektseiten konnten nicht geladen werden", error);
    return null;
  });
  for (const project of projekte?.projects ?? []) push(`/projekte/${project.slug}`, 0.7, "monthly");

  // ── Dynamic pages (builder + landing + services) ─────────────────────────
  // Auto-includes any future published page not curated above; dedupe keeps the
  // curated priority when a slug is already listed.
  if (config.includeBuilderPages || config.includeServices) {
    // Public sitemap: published only (was RLS pages_public_read_published).
    const pagesData = await safeRows("Seiten", () =>
      db
        .select({ slug: pages.slug, pageType: pages.pageType, updatedAt: pages.updatedAt })
        .from(pages)
        .where(eq(pages.status, "published")),
    );

    for (const page of pagesData) {
      // Code-Seiten stehen oben schon als feste Routen („home" ist „/").
      if (page.slug === "home" || page.slug in PAGE_SECTION_DEFS) continue;
      const lastModified = page.updatedAt ?? new Date();
      if (page.pageType === "service_page") {
        if (!config.includeServices) continue;
        push(`/services/${page.slug}`, 0.7, config.defaultChangeFreq, lastModified);
      } else {
        if (!config.includeBuilderPages && page.pageType === "builder_page") continue;
        push(`/${page.slug}`, 0.6, config.defaultChangeFreq, lastModified);
      }
    }
  }

  // ── Blog posts ───────────────────────────────────────────────────────────
  if (config.includeBlog && modules.blog) {
    // was RLS "Anyone can read published blog posts"
    const blogData = await safeRows("Blogbeitraege", () =>
      db
        .select({ slug: blogPosts.slug, updatedAt: blogPosts.updatedAt })
        .from(blogPosts)
        .where(eq(blogPosts.status, "published")),
    );

    for (const post of blogData) {
      push(`/blog/${post.slug}`, 0.6, config.defaultChangeFreq, post.updatedAt ?? new Date());
    }
  }

  // ── Quizze (published only) + Termin-Detailseiten (active only) ──────────
  // Explicit filters: the RLS policies that used to hide drafts are gone.
  if (modules.quiz) {
    const quizRows = await safeRows("Quizze", () =>
      db
        .select({ slug: quizzes.slug, updatedAt: quizzes.updatedAt })
        .from(quizzes)
        .where(eq(quizzes.isPublished, true)),
    );
    for (const q of quizRows) push(`/quiz/${q.slug}`, 0.4, "monthly", q.updatedAt ?? new Date());
  }

  const eventRows = await safeRows("Events", () =>
    db.select({ slug: events.slug, updatedAt: events.updatedAt }).from(events).where(eq(events.isActive, true)),
  );
  for (const e of eventRows) push(`/events/${e.slug}`, 0.5, "weekly", e.updatedAt ?? new Date());

  return entries;
}
