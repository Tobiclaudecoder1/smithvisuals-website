export type BlogPostStatus = "draft" | "published" | "archived";

export type BlogPost = {
  id: number;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  status: BlogPostStatus;
  author_name: string | null;
  published_at: string | null;
  meta_title: string | null;
  meta_description: string | null;
  reading_time_minutes: number;
  created_at: string;
  updated_at: string;
};

export type BlogCategory = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  sort_order: number;
  created_at: string;
};

export type BlogPostWithCategories = BlogPost & {
  categories: BlogCategory[];
};

export const BLOG_STATUS_LABELS: Record<BlogPostStatus, string> = {
  draft: "Entwurf",
  published: "Veröffentlicht",
  archived: "Archiviert",
};

export const BLOG_STATUS_COLORS: Record<BlogPostStatus, string> = {
  draft: "bg-yellow-500/20 text-yellow-400",
  published: "bg-green-500/20 text-green-400",
  archived: "bg-muted text-muted-foreground",
};
