import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pages as pagesTable, pageSeo } from "@/lib/db/schema/pages";
import { blogPosts } from "@/lib/db/schema/blog";
import { toPageSeo } from "@/lib/seo/get-page-seo";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";
import SeoManagerClient from "@/components/admin/seo/seo-manager-client";
import type { PageSeo } from "@/lib/seo/types";
import { revalidateSeoRoutes } from "@/lib/seo/cache";
import { isAiAvailable } from "@/lib/ai/ai-helper";
import { generateSeoTitle, generateSeoDescription } from "@/lib/ai/ai-actions";
import {
  getSitemapConfig,
  saveSitemapConfig as saveSitemapConfigStore,
  type SitemapConfig,
} from "@/lib/seo/sitemap-config";
import { revalidatePath } from "next/cache";

export const metadata = { title: "SEO-Manager | Admin" };

export default function AdminSeoPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="SEO-Manager wird geladen …" animation="spinner" />
        </div>
      }
    >
      <AdminSeoContent />
    </Suspense>
  );
}

type DetectedRoute = {
  route: string;
  label: string;
  source: "static" | "builder" | "service" | "blog";
};

const STATIC_ROUTES: DetectedRoute[] = [
  { route: "/", label: "Home", source: "static" },
  { route: "/about-me", label: "Über Mich", source: "static" },
  { route: "/blog", label: "Blog", source: "static" },
  { route: "/contact", label: "Kontakt", source: "static" },
  { route: "/agb", label: "AGB", source: "static" },
  { route: "/impressum", label: "Impressum", source: "static" },
];

async function AdminSeoContent() {
  noStore();
  // AUTHZ: the (admin) layout already calls requireAdminAccess(); repeated here
  // so the read path fails closed on its own now that RLS is gone.
  await requireAdminAccess();

  const aiAvail = await isAiAvailable();

  // Fetch existing SEO entries, pages, blog posts, and sitemap config in parallel
  const [seoRows, pages, blogPostRows, sitemapCfg] = await Promise.all([
    db.select().from(pageSeo).orderBy(asc(pageSeo.route)),
    db
      .select({
        slug: pagesTable.slug,
        title: pagesTable.title,
        page_type: pagesTable.pageType,
      })
      .from(pagesTable)
      .where(eq(pagesTable.status, "published")),
    db
      .select({ slug: blogPosts.slug, title: blogPosts.title })
      .from(blogPosts)
      .where(eq(blogPosts.status, "published")),
    getSitemapConfig(),
  ]);

  const entries: PageSeo[] = seoRows.map(toPageSeo);

  // Build detected routes from all sources
  const detectedRoutes: DetectedRoute[] = [...STATIC_ROUTES];

  // Builder pages → /[slug]
  for (const page of pages) {
    if (page.page_type === "service_page") {
      detectedRoutes.push({
        route: `/services/${page.slug}`,
        label: page.title ?? page.slug,
        source: "service",
      });
    } else if (page.page_type === "builder_page") {
      detectedRoutes.push({
        route: `/${page.slug}`,
        label: page.title ?? page.slug,
        source: "builder",
      });
    } else if (page.page_type === "landing_page" && page.slug === "home") {
      // Already in static routes as /
    } else if (page.page_type === "landing_page") {
      detectedRoutes.push({
        route: `/${page.slug}`,
        label: page.title ?? page.slug,
        source: "builder",
      });
    }
  }

  // Blog posts → /blog/[slug]
  for (const post of blogPostRows) {
    detectedRoutes.push({
      route: `/blog/${post.slug}`,
      label: post.title,
      source: "blog",
    });
  }

  // Deduplicate (static routes take priority)
  const routeSet = new Set<string>();
  const uniqueRoutes: DetectedRoute[] = [];
  for (const r of detectedRoutes) {
    if (!routeSet.has(r.route)) {
      routeSet.add(r.route);
      uniqueRoutes.push(r);
    }
  }

  async function saveSeo(
    entry: Omit<PageSeo, "id" | "updated_at"> & { id?: number },
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    const payload = {
      route: entry.route,
      metaTitle: entry.meta_title || null,
      metaDescription: entry.meta_description || null,
      ogTitle: entry.og_title || null,
      ogDescription: entry.og_description || null,
      ogImageUrl: entry.og_image_url || null,
      canonicalUrl: entry.canonical_url || null,
      noIndex: entry.no_index,
      structuredData: entry.structured_data || null,
      focusKeyword: entry.focus_keyword || null,
      focusKeywordSynonyms: entry.focus_keyword_synonyms || null,
      robotsMeta: entry.robots_meta || null,
      schemaType: entry.schema_type || null,
      updatedAt: new Date(),
    };

    try {
      if (entry.id) {
        await db.update(pageSeo).set(payload).where(eq(pageSeo.id, entry.id));
      } else {
        await db.insert(pageSeo).values(payload);
      }
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Unknown database error" };
    }

    revalidateSeoRoutes(entry.route);
    return { error: null };
  }

  async function deleteSeo(id: number): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      const [deleted] = await db
        .delete(pageSeo)
        .where(eq(pageSeo.id, id))
        .returning({ route: pageSeo.route });
      revalidateSeoRoutes(deleted?.route);
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Unknown database error" };
    }
    return { error: null };
  }

  async function handleSaveSitemapConfig(
    config: SitemapConfig,
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    const result = await saveSitemapConfigStore(config);
    if (!result.error) {
      revalidatePath("/sitemap.xml");
      revalidatePath("/robots.txt");
    }
    return result;
  }

  async function handleRevalidateSitemap(): Promise<void> {
    "use server";
    await requireAdminAccess();
    revalidatePath("/sitemap.xml");
    revalidatePath("/robots.txt");
  }

  return (
    <SeoManagerClient
      entries={entries}
      detectedRoutes={uniqueRoutes}
      saveSeo={saveSeo}
      deleteSeo={deleteSeo}
      aiAvailable={aiAvail}
      generateTitle={generateSeoTitle}
      generateDescription={generateSeoDescription}
      sitemapConfig={sitemapCfg}
      saveSitemapConfig={handleSaveSitemapConfig}
      revalidateSitemap={handleRevalidateSitemap}
    />
  );
}
