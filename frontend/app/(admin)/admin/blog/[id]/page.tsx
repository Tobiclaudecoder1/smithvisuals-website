import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import { db } from "@/lib/db/client";
import { blogPostCategories, blogPosts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getModuleConfig } from "@/lib/modules/module-store";
import BlogEditorClient from "@/components/admin/blog/blog-editor-client";
import { getAllCategories, toBlogPost } from "@/lib/blog/repository";
import type { BlogPost } from "@/lib/blog/types";
import { revalidateBlogRoutes } from "@/lib/blog/cache";
import { isAiAvailable } from "@/lib/ai/ai-helper";
import {
  generateBlogExcerpt,
  generateBlogMetaTitle,
  generateBlogMetaDescription,
  generateBlogContent,
} from "@/lib/ai/ai-actions";

export const metadata = { title: "Blog-Editor | Admin" };

type BlogEditorPageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminBlogEditorPage({ params }: BlogEditorPageProps) {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).blog) notFound();

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Blog</p>
        <h1 className="mt-1 text-2xl font-semibold">Blog Editor</h1>
      </div>
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loading label="Editor wird geladen …" animation="spinner" />
          </div>
        }
      >
        <AdminBlogEditorContent params={params} />
      </Suspense>
    </main>
  );
}

async function AdminBlogEditorContent({ params }: BlogEditorPageProps) {
  noStore();

  const { id } = await params;
  const isNew = id === "new";

  let post: BlogPost | null = null;
  let postCategoryIds: number[] = [];

  if (!isNew) {
    const numId = parseInt(id, 10);
    if (isNaN(numId)) notFound();

    const [row] = await db.select().from(blogPosts).where(eq(blogPosts.id, numId)).limit(1);
    if (!row) notFound();
    post = toBlogPost(row);

    const cats = await db
      .select({ categoryId: blogPostCategories.categoryId })
      .from(blogPostCategories)
      .where(eq(blogPostCategories.postId, numId));
    postCategoryIds = cats.map((r) => r.categoryId);
  }

  const [categories, aiAvail] = await Promise.all([getAllCategories(), isAiAvailable()]);

  // Server actions
  async function savePost(
    data: {
      id?: number;
      title: string;
      slug: string;
      excerpt: string | null;
      content: string;
      cover_image_url: string | null;
      status: string;
      author_name: string | null;
      meta_title: string | null;
      meta_description: string | null;
      reading_time_minutes: number;
      category_ids: number[];
    },
  ): Promise<{ error: string | null; id?: number }> {
    "use server";
    await requireAdminAccess();

    const postData = {
      title: data.title,
      slug: data.slug,
      excerpt: data.excerpt,
      content: data.content,
      coverImageUrl: data.cover_image_url,
      status: data.status,
      authorName: data.author_name,
      metaTitle: data.meta_title,
      metaDescription: data.meta_description,
      readingTimeMinutes: data.reading_time_minutes,
      updatedAt: new Date(),
    };

    try {
      let postId: number;

      if (data.id) {
        const [existing] = await db
          .select({ publishedAt: blogPosts.publishedAt })
          .from(blogPosts)
          .where(eq(blogPosts.id, data.id))
          .limit(1);
        // If publishing for the first time, stamp published_at.
        const publishedAt =
          data.status === "published" && !existing?.publishedAt
            ? { publishedAt: new Date() }
            : {};
        await db
          .update(blogPosts)
          .set({ ...postData, ...publishedAt })
          .where(eq(blogPosts.id, data.id));
        postId = data.id;
      } else {
        const [created] = await db
          .insert(blogPosts)
          .values({
            ...postData,
            publishedAt: data.status === "published" ? new Date() : null,
          })
          .returning({ id: blogPosts.id });
        postId = created.id;
      }

      // Update categories
      await db.delete(blogPostCategories).where(eq(blogPostCategories.postId, postId));
      if (data.category_ids.length > 0) {
        await db.insert(blogPostCategories).values(
          data.category_ids.map((cid) => ({ postId, categoryId: cid })),
        );
      }

      revalidateBlogRoutes(data.slug);
      return { error: null, id: postId };
    } catch (err) {
      return { error: err instanceof Error ? err.message : String(err) };
    }
  }

  return (
    <BlogEditorClient
      post={post}
      categories={categories}
      postCategoryIds={postCategoryIds}
      savePost={savePost}
      aiAvailable={aiAvail}
      generateExcerpt={generateBlogExcerpt}
      generateMetaTitle={generateBlogMetaTitle}
      generateMetaDescription={generateBlogMetaDescription}
      generateContent={generateBlogContent}
    />
  );
}
