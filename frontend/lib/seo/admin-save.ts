import { db } from "@/lib/db/client";
import { pageSeo } from "@/lib/db/schema/pages";
import { revalidateSeoRoutes } from "@/lib/seo/cache";

// Upsert der Kern-SEO-Felder einer Route — genutzt vom SEO-Tab in
// /admin/seiten/[slug]. Der volle Editor bleibt /admin/seo.
//
// AUTHZ: unchanged. This already ran on the service-role client, i.e. RLS was
// bypassed and the real gate is requireAdminAccess() in the calling server
// action — which matches page_seo's old admin-role-only write policy.
export async function upsertPageSeoFields(
  route: string,
  fields: {
    meta_title: string;
    meta_description: string;
    focus_keyword: string;
    og_image_url: string;
    canonical_url: string;
    no_index: boolean;
  },
): Promise<{ error: string | null }> {
  try {
    const payload = {
      metaTitle: fields.meta_title.trim() || null,
      metaDescription: fields.meta_description.trim() || null,
      focusKeyword: fields.focus_keyword.trim() || null,
      ogImageUrl: fields.og_image_url.trim() || null,
      canonicalUrl: fields.canonical_url.trim() || null,
      noIndex: fields.no_index,
      updatedAt: new Date(),
    };

    // Route is UNIQUE, so ON CONFLICT replaces the old
    // read-then-update-or-insert pair — one roundtrip, no race.
    await db
      .insert(pageSeo)
      .values({ route, ...payload })
      .onConflictDoUpdate({ target: pageSeo.route, set: payload });

    revalidateSeoRoutes(route);
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Unknown error." };
  }
}
