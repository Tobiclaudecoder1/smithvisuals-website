import { unstable_cache } from "next/cache";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pageDocuments, pages } from "@/lib/db/schema/pages";
import { documentToBuilderPage, type PageDocument } from "./page-document";
import type { BuilderPage } from "@/lib/page-builder/types";
import { BUILDER_PAGES_TAG, builderPageTag } from "./cache";
import { normalizeBuilderSlug } from "./reserved-slugs";
import { PAGE_TYPE_BUILDER } from "./page-types";

async function fetchPublishedPageBySlugFromDb(
  normalizedSlug: string,
): Promise<BuilderPage | null> {
  // `status = 'published'` was also enforced by the pages_public_read_published
  // RLS policy; it stays in the WHERE clause now that RLS is gone.
  const [pageData] = await db
    .select({
      id: pages.id,
      title: pages.title,
      slug: pages.slug,
      status: pages.status,
      css: pages.css,
      maxWidth: pages.maxWidth,
      maxWidthMobile: pages.maxWidthMobile,
      gutterX: pages.gutterX,
      gutterXMobile: pages.gutterXMobile,
      style: pages.style,
    })
    .from(pages)
    .where(
      and(
        eq(pages.slug, normalizedSlug),
        eq(pages.status, "published"),
        eq(pages.pageType, PAGE_TYPE_BUILDER),
      ),
    )
    .limit(1);

  if (!pageData) {
    return null;
  }

  const [localized] = await db.select({
    document: pageDocuments.publishedDocument,
    revision: pageDocuments.revision,
    locale: pageDocuments.locale,
  }).from(pageDocuments).where(and(
    eq(pageDocuments.pageId, pageData.id),
    eq(pageDocuments.locale, "de"),
  )).limit(1);
  if (localized?.document) {
    return {
      ...documentToBuilderPage(localized.document as PageDocument, {
        id: pageData.id, slug: pageData.slug, status: "published",
      }),
      revision: localized.revision,
      locale: localized.locale,
    };
  }

  // Hard cutover: pages without a published Page Document are not public.
  return null;
}

export async function getPublishedPageBySlug(
  slug: string,
): Promise<BuilderPage | null> {
  const normalizedSlug = normalizeBuilderSlug(slug);

  if (process.env.NODE_ENV !== "production") {
    return fetchPublishedPageBySlugFromDb(normalizedSlug);
  }

  const getCachedBySlug = unstable_cache(
    async () => fetchPublishedPageBySlugFromDb(normalizedSlug),
    ["builder-page-by-slug-v4", normalizedSlug],
    {
      tags: [BUILDER_PAGES_TAG, builderPageTag(normalizedSlug)],
      revalidate: false,
    },
  );

  const cachedResult = await getCachedBySlug();
  if (cachedResult) return cachedResult;

  // Avoid stale negative cache entries after content/policy changes.
  return fetchPublishedPageBySlugFromDb(normalizedSlug);
}
