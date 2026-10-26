import { revalidatePath, revalidateTag } from "next/cache";

export const BLOG_POSTS_TAG = "blog:posts";
export const BLOG_CATEGORIES_TAG = "blog:categories";

export function blogPostTag(slug: string) {
  return `blog:post:${slug}`;
}

export function revalidateBlogRoutes(slug?: string) {
  revalidateTag(BLOG_POSTS_TAG, "max");
  revalidateTag(BLOG_CATEGORIES_TAG, "max");
  revalidatePath("/blog");
  revalidatePath("/admin/blog");

  if (slug) {
    revalidateTag(blogPostTag(slug), "max");
    revalidatePath(`/blog/${slug}`);
  }
}
