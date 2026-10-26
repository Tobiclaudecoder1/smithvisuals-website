"use server";

import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pages } from "@/lib/db/schema/pages";
import { pageSections } from "@/lib/db/schema/pages";
import { components, componentsSection } from "@/lib/db/schema/components";
import { revalidateBuilderRoutes } from "@/lib/page-builder/cache";

// ---------------------------------------------------------------------------
// Builder-Sektionen in Code-Seiten einfügen/entfernen (Abschnitte-Tab in
// /admin/seiten/[slug] und Live-Editor).
//
// AUTHZ: ran on the service-role client before, i.e. RLS was already bypassed.
// Every export gates on requireAdminApiAuth() — these are callable from public
// pages (frontend edit mode), so the guard is the only protection.
// ---------------------------------------------------------------------------

export type AvailableComponent = { id: number; key: string; name: string };

const dbError = (err: unknown) =>
  err instanceof Error ? err.message : "Unknown database error";

export async function listAvailableBuilderComponents(): Promise<AvailableComponent[]> {
  if (!(await requireAdminApiAuth())) return [];
  try {
    const rows = await db
      .select({ id: components.id, key: components.key, name: components.name })
      .from(components)
      .orderBy(asc(components.key));
    return rows
      .filter((c): c is { id: number; key: string; name: string | null } => Boolean(c.key))
      .map((c) => ({ id: c.id, key: c.key, name: c.name?.trim() || c.key }));
  } catch (err) {
    console.error("[builder-sections] listAvailableBuilderComponents failed:", err);
    return [];
  }
}

export async function addBuilderSectionToPage(
  slug: string,
  componentKey: string,
): Promise<{ error: string | null }> {
  if (!(await requireAdminApiAuth())) return { error: "Nicht autorisiert." };

  try {
    const [page] = await db
      .select({ id: pages.id })
      .from(pages)
      .where(eq(pages.slug, slug))
      .limit(1);
    if (!page) return { error: `Seite "${slug}" nicht gefunden.` };

    const [comp] = await db
      .select({ id: components.id })
      .from(components)
      .where(eq(components.key, componentKey))
      .limit(1);
    if (!comp) return { error: `Komponente "${componentKey}" nicht gefunden.` };

    const [maxRow] = await db
      .select({ sortOrder: pageSections.sortOrder })
      .from(pageSections)
      .where(eq(pageSections.pageId, page.id))
      .orderBy(desc(pageSections.sortOrder))
      .limit(1);
    const nextOrder = (maxRow?.sortOrder ?? -1) + 1;

    const [sectionRow] = await db
      .insert(pageSections)
      .values({ pageId: page.id, name: componentKey, sortOrder: nextOrder })
      .returning({ id: pageSections.id });

    await db.insert(componentsSection).values({
      pageSectionId: sectionRow.id,
      componentId: comp.id,
      sortOrder: 0,
      instanceProps: {},
    });

    revalidateBuilderRoutes(slug);
    return { error: null };
  } catch (err) {
    console.error("[builder-sections] addBuilderSectionToPage failed:", err);
    return { error: dbError(err) };
  }
}

export async function removeBuilderSectionFromPage(
  slug: string,
  sectionId: number,
): Promise<{ error: string | null }> {
  if (!(await requireAdminApiAuth())) return { error: "Nicht autorisiert." };

  try {
    await db.delete(componentsSection).where(eq(componentsSection.pageSectionId, sectionId));
    await db.delete(pageSections).where(eq(pageSections.id, sectionId));

    revalidateBuilderRoutes(slug);
    return { error: null };
  } catch (err) {
    console.error("[builder-sections] removeBuilderSectionFromPage failed:", err);
    return { error: dbError(err) };
  }
}
