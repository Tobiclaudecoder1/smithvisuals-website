import { and, eq } from "drizzle-orm";
import { getBuilderRegistryEntries } from "@/components/pagebuilder/shared/component-registry";
import { db } from "@/lib/db/client";
import { pageDocuments, pages } from "@/lib/db/schema/pages";
import { documentToBuilderPage, type PageDocument } from "./page-document";
import { resolveComponentSchema } from "@/lib/site/schemas";
import { PAGE_TYPE_BUILDER } from "@/lib/page-builder/page-types";
import { sanitizeStyleProps } from "@/lib/page-builder/style-props";
import type {
  BuilderStatus,
  EditorAvailableComponent,
  EditorPageData,
} from "@/lib/page-builder/types";
import { normalizeBuilderSlug } from "./reserved-slugs";

/**
 * AUTHZ: previously read through `createAdminClient()` (service role), i.e. RLS
 * was already bypassed and the gate lives in the caller. The only caller is
 * `app/(admin)/admin/pagebuilder/page/[slug]/page.tsx`, which sits under
 * `app/(admin)/layout.tsx` → `requireAdminAccess()`. Unchanged by this port.
 */
export async function getPageForEditorBySlug(
  slug: string,
): Promise<EditorPageData | null> {
  const normalizedSlug = normalizeBuilderSlug(slug);
  if (normalizedSlug.includes(".")) {
    return null;
  }

  let pageData;
  try {
    [pageData] = await db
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
        pageType: pages.pageType,
      })
      .from(pages)
      // Bewusst ohne page_type-Filter: eine Code-Seite (landing_page/
      // service_page) mit demselben Slug muss hier auffallen, sonst zeigt der
      // Editor eine leere Hülle an und der erste Save kapert deren Zeile.
      .where(eq(pages.slug, normalizedSlug))
      .limit(1);
  } catch (error) {
    console.error("[page-builder] loading page for editor failed", error);
    return null;
  }

  // Slug ist von einer Nicht-Builder-Seite belegt → 404 statt leerer Hülle.
  if (pageData && pageData.pageType !== PAGE_TYPE_BUILDER) {
    return null;
  }

  if (!pageData) {
    return {
      id: 0,
      title: normalizedSlug,
      slug: normalizedSlug,
      status: "draft",
      css: null,
      maxWidth: 1280,
      maxWidthMobile: 430,
      gutterX: 24,
      gutterXMobile: 16,
      style: {},
      sections: [],
      locale: "de",
      revision: 0,
    };
  }

  const [localized] = await db.select({
    document: pageDocuments.draftDocument,
    revision: pageDocuments.revision,
    locale: pageDocuments.locale,
  }).from(pageDocuments).where(and(
    eq(pageDocuments.pageId, pageData.id),
    eq(pageDocuments.locale, "de"),
  )).limit(1);
  if (localized?.document) {
    return {
      ...documentToBuilderPage(localized.document as PageDocument, {
        id: pageData.id,
        slug: pageData.slug,
        status: (pageData.status ?? "draft") as BuilderStatus,
      }),
      revision: localized.revision,
      locale: localized.locale,
    };
  }

  // Hard cutover: a page without a document starts empty. Legacy section
  // tables are deliberately never read again.
  return {
    id: pageData.id,
    title: pageData.title,
    slug: pageData.slug,
    status: (pageData.status ?? "draft") as BuilderStatus,
    css: pageData.css,
    maxWidth: pageData.maxWidth,
    maxWidthMobile: pageData.maxWidthMobile,
    gutterX: pageData.gutterX,
    gutterXMobile: pageData.gutterXMobile,
    style: sanitizeStyleProps(pageData.style),
    sections: [],
    locale: "de",
    revision: 0,
  };
}

function registryOnlyComponents(): EditorAvailableComponent[] {
  return getBuilderRegistryEntries().map((entry, index) => ({
    id: -1 - index,
    key: entry.key,
    name: entry.name,
    path: null,
    renderMode: "registry" as const,
    templateHtml: null,
    sourceCode: null,
    defaultProps: entry.defaultProps,
    propsSchema: resolveComponentSchema(entry.key, {}, entry.defaultProps),
  }));
}

/**
 * AUTHZ: same as above — service-role read, admin-gated caller. The old
 * `components_public_read_active` policy never applied here, so inactive
 * definitions keep showing up in the editor's component palette.
 */
export async function getAvailableBuilderComponents(): Promise<
  EditorAvailableComponent[]
> {
  return registryOnlyComponents();
}
