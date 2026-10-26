import { unstable_cache } from "next/cache";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { blogCategories, blogPosts } from "@/lib/db/schema";
import { BLOG_POSTS_TAG, blogPostTag } from "./cache";
import type { BlogCategory, BlogPost } from "./types";

type PostRow = typeof blogPosts.$inferSelect;
type CategoryRow = typeof blogCategories.$inferSelect;

/** Drizzle camelCase row -> the snake_case shape callers have always consumed. */
export function toBlogPost(row: PostRow): BlogPost {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    excerpt: row.excerpt,
    content: row.content,
    cover_image_url: row.coverImageUrl,
    status: row.status as BlogPost["status"],
    author_name: row.authorName,
    published_at: row.publishedAt?.toISOString() ?? null,
    meta_title: row.metaTitle,
    meta_description: row.metaDescription,
    reading_time_minutes: row.readingTimeMinutes,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

export function toBlogCategory(row: CategoryRow): BlogCategory {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    sort_order: row.sortOrder,
    created_at: row.createdAt.toISOString(),
  };
}

/** Categories, admin sort order. Used by the public landing page and the admin UI. */
export async function getAllCategories(): Promise<BlogCategory[]> {
  const rows = await db
    .select()
    .from(blogCategories)
    .orderBy(asc(blogCategories.sortOrder));
  return rows.map(toBlogCategory);
}

/**
 * All published posts, newest first.
 *
 * Cached (tagged with BLOG_POSTS_TAG) so the landing page and /blog don't hit
 * Postgres on every request. Admin writes call `revalidateBlogRoutes()`, which
 * invalidates this tag immediately; `revalidate` is only a staleness backstop.
 *
 * authz: `status = 'published'` is the old "Anyone can read published blog
 * posts" RLS policy, now enforced here. Do not relax — this feeds public pages.
 */
export const getPublishedPosts = unstable_cache(
  async (): Promise<BlogPost[]> => {
    const rows = await db
      .select()
      .from(blogPosts)
      .where(eq(blogPosts.status, "published"))
      .orderBy(sql`${blogPosts.publishedAt} desc nulls last`, desc(blogPosts.createdAt));
    return rows.map(toBlogPost);
  },
  ["blog-published-posts"],
  { tags: [BLOG_POSTS_TAG], revalidate: 300 },
);

/** A single published post by slug (null if missing / not published). */
export async function getPublishedPostBySlug(slug: string): Promise<BlogPost | null> {
  const getCached = unstable_cache(
    async (s: string): Promise<BlogPost | null> => {
      const [row] = await db
        .select()
        .from(blogPosts)
        .where(and(eq(blogPosts.slug, s), eq(blogPosts.status, "published")))
        .limit(1);
      return row ? toBlogPost(row) : null;
    },
    ["blog-post-by-slug"],
    { tags: [BLOG_POSTS_TAG, blogPostTag(slug)], revalidate: 300 },
  );
  return getCached(slug);
}
