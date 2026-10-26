import { and, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pageDocuments, pages } from "@/lib/db/schema/pages";
import { createPageDocument, PAGE_DOCUMENT_SCHEMA_VERSION } from "@/lib/page-builder/page-document";
import { PAGE_TYPE_BUILDER } from "@/lib/page-builder/page-types";
import { normalizeBuilderSlug } from "@/lib/page-builder/reserved-slugs";
import type { SavePagePayload, SavePageResponse } from "@/lib/page-builder/types";
import { normalizeStatus } from "./utils";
import { getBuilderRegistryKeys } from "@/components/pagebuilder/shared/component-registry";

export class PageDocumentConflictError extends Error {
  constructor(public readonly currentRevision: number) {
    super(`Die Seite wurde zwischenzeitlich geändert (aktuelle Revision: ${currentRevision}). Bitte neu laden.`);
    this.name = "PageDocumentConflictError";
  }
}

export async function saveBuilderPageToDatabase(slug: string, payload: SavePagePayload): Promise<SavePageResponse> {
  const normalizedSlug = normalizeBuilderSlug(slug);
  const locale = payload.locale?.trim().toLowerCase() || "de";
  if (!/^[a-z]{2}(?:-[a-z]{2})?$/.test(locale)) throw new Error("Ungültige Locale.");
  const expectedRevision = payload.expectedRevision ?? 0;
  const status = normalizeStatus(payload.status);
  const document = createPageDocument(payload);
  const knownComponents = new Set(getBuilderRegistryKeys());
  const unknownComponents = [...new Set(document.sections.flatMap((section) =>
    (section.components ?? []).map((component) => component.componentKey ?? "").filter((key) => !knownComponents.has(key)),
  ))];
  if (unknownComponents.length > 0) {
    throw new Error(`Unbekannte Komponenten: ${unknownComponents.join(", ")}`);
  }

  return db.transaction(async (tx) => {
    const [page] = await tx.insert(pages).values({
      slug: normalizedSlug, title: document.title ?? normalizedSlug, status,
      pageType: PAGE_TYPE_BUILDER, updatedAt: new Date(),
    }).onConflictDoUpdate({
      target: pages.slug, setWhere: eq(pages.pageType, PAGE_TYPE_BUILDER),
      set: { title: document.title, status, updatedAt: new Date() },
    }).returning({ id: pages.id });
    if (!page) throw new Error(`Slug "${normalizedSlug}" ist keine Builder-Seite.`);

    const now = new Date();
    if (expectedRevision === 0) {
      const inserted = await tx.insert(pageDocuments).values({
        pageId: page.id, locale, draftDocument: document,
        publishedDocument: status === "published" ? document : null,
        publishedAt: status === "published" ? now : null,
        schemaVersion: PAGE_DOCUMENT_SCHEMA_VERSION, revision: 1, updatedAt: now,
      }).onConflictDoNothing({ target: [pageDocuments.pageId, pageDocuments.locale] })
        .returning({ revision: pageDocuments.revision });
      if (inserted[0]) return { ok: true, slug: normalizedSlug, revision: inserted[0].revision };
    } else {
      const updated = await tx.update(pageDocuments).set({
        draftDocument: document,
        publishedDocument: status === "published" ? document : sql`${pageDocuments.publishedDocument}`,
        publishedAt: status === "published" ? now : sql`${pageDocuments.publishedAt}`,
        schemaVersion: PAGE_DOCUMENT_SCHEMA_VERSION,
        revision: sql`${pageDocuments.revision} + 1`, updatedAt: now,
      }).where(and(eq(pageDocuments.pageId, page.id), eq(pageDocuments.locale, locale), eq(pageDocuments.revision, expectedRevision)))
        .returning({ revision: pageDocuments.revision });
      if (updated[0]) return { ok: true, slug: normalizedSlug, revision: updated[0].revision };
    }

    const [current] = await tx.select({ revision: pageDocuments.revision }).from(pageDocuments)
      .where(and(eq(pageDocuments.pageId, page.id), eq(pageDocuments.locale, locale))).limit(1);
    throw new PageDocumentConflictError(current?.revision ?? 0);
  });
}
