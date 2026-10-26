import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import { db } from "@/lib/db/client";
import { blogCategories, blogPostCategories, blogPosts } from "@/lib/db/schema";
import { desc, eq, inArray } from "drizzle-orm";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getModuleConfig } from "@/lib/modules/module-store";
import BlogListClient from "@/components/admin/blog/blog-list-client";
import { getAllCategories, toBlogPost } from "@/lib/blog/repository";
import { revalidateBlogRoutes } from "@/lib/blog/cache";

export const metadata = { title: "Blog | Admin" };

/** Drizzle throws where supabase returned `{ error }`; keep the caller's shape. */
async function action(fn: () => Promise<void>): Promise<{ error: string | null }> {
  try {
    await fn();
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : String(err) };
  }
}

export default async function AdminBlogPage() {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).blog) notFound();

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Admin</p>
        <h1 className="mt-1 text-2xl font-semibold">Blog</h1>
      </div>
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loading label="Blog wird geladen …" animation="spinner" />
          </div>
        }
      >
        <AdminBlogContent />
      </Suspense>
    </main>
  );
}

async function AdminBlogContent() {
  noStore();

  const [postRows, categories] = await Promise.all([
    db.select().from(blogPosts).orderBy(desc(blogPosts.updatedAt)).limit(500),
    getAllCategories(),
  ]);

  const posts = postRows.map(toBlogPost);

  // Fetch post-category mappings
  const postIds = posts.map((p) => p.id);
  const mappings = postIds.length > 0
    ? await db
        .select()
        .from(blogPostCategories)
        .where(inArray(blogPostCategories.postId, postIds))
    : [];

  // Build category map per post
  const categoryMap = new Map<number, number[]>();
  for (const m of mappings) {
    const existing = categoryMap.get(m.postId) ?? [];
    existing.push(m.categoryId);
    categoryMap.set(m.postId, existing);
  }

  // Server actions
  async function deletePost(id: number): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return action(async () => {
      const [deleted] = await db
        .delete(blogPosts)
        .where(eq(blogPosts.id, id))
        .returning({ slug: blogPosts.slug });
      revalidateBlogRoutes(deleted?.slug);
    });
  }

  async function updatePostStatus(
    id: number,
    status: string,
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return action(async () => {
      const [existing] = await db
        .select({ slug: blogPosts.slug, publishedAt: blogPosts.publishedAt })
        .from(blogPosts)
        .where(eq(blogPosts.id, id))
        .limit(1);
      // Set published_at the first time a post goes public.
      const publishedAt =
        status === "published" && !existing?.publishedAt ? { publishedAt: new Date() } : {};
      await db
        .update(blogPosts)
        .set({ status, updatedAt: new Date(), ...publishedAt })
        .where(eq(blogPosts.id, id));
      revalidateBlogRoutes(existing?.slug);
    });
  }

  async function createCategory(
    name: string,
    slug: string,
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return action(async () => {
      await db
        .insert(blogCategories)
        .values({ name, slug: slug.toLowerCase().replace(/\s+/g, "-") });
      revalidateBlogRoutes();
    });
  }

  async function deleteCategory(id: number): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return action(async () => {
      await db.delete(blogCategories).where(eq(blogCategories.id, id));
      revalidateBlogRoutes();
    });
  }

  return (
    <BlogListClient
      posts={posts}
      categories={categories}
      postCategoryMap={Object.fromEntries(categoryMap)}
      deletePost={deletePost}
      updatePostStatus={updatePostStatus}
      createCategory={createCategory}
      deleteCategory={deleteCategory}
    />
  );
}
