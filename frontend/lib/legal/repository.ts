import { unstable_cache } from "next/cache";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { legalPages } from "@/lib/db/schema/legal";
import { LEGAL_PAGES_TAG, legalPageTag } from "./cache";
import type { LegalPage } from "./types";

// AUTHZ: legal_pages RLS was `public read active` (qual: true — every row
// readable by anon) + service_role write. Reads stay unfiltered; writes live in
// the admin-gated server action in app/(admin)/admin/legal/page.tsx.

type LegalRow = typeof legalPages.$inferSelect;

/** Drizzle camelCase row → the snake_case shape supabase returned (callers rely on it). */
function toLegalPage(row: LegalRow): LegalPage {
  return {
    id: row.id,
    key: row.key,
    label: row.label,
    title_de: row.titleDe,
    title_en: row.titleEn,
    content_de: row.contentDe,
    content_en: row.contentEn,
    is_active_de: row.isActiveDe,
    is_active_en: row.isActiveEn,
    updated_at: row.updatedAt.toISOString(),
  };
}

/** Fetch a single legal page by key — cached with tags */
export const getLegalPageByKey = unstable_cache(
  async (key: string): Promise<LegalPage | null> => {
    const [row] = await db.select().from(legalPages).where(eq(legalPages.key, key)).limit(1);
    return row ? toLegalPage(row) : null;
  },
  ["legal-page-by-key"],
  {
    tags: [LEGAL_PAGES_TAG],
    revalidate: false, // only invalidated via tags
  },
);

/** Fetch a legal page with its specific tag for granular invalidation */
export async function getLegalPage(key: string): Promise<LegalPage | null> {
  const taggedFetch = unstable_cache(
    async () => {
      const [row] = await db.select().from(legalPages).where(eq(legalPages.key, key)).limit(1);
      return row ? toLegalPage(row) : null;
    },
    [`legal-page-${key}`],
    {
      tags: [LEGAL_PAGES_TAG, legalPageTag(key)],
      revalidate: false,
    },
  );
  return taggedFetch();
}

/** Fetch all legal pages — cached */
export const getAllLegalPages = unstable_cache(
  async (): Promise<LegalPage[]> => {
    const rows = await db.select().from(legalPages).orderBy(asc(legalPages.id));
    return rows.map(toLegalPage);
  },
  ["legal-pages-all"],
  {
    tags: [LEGAL_PAGES_TAG],
    revalidate: false,
  },
);
