import { pgTable, bigint, text, integer, timestamp, primaryKey } from "drizzle-orm/pg-core";

export const blogCategories = pgTable("blog_categories", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** `blog_posts.search_vector`: siehe Kommentar an `pages` — nur in Migration 0011. */
export const blogPosts = pgTable("blog_posts", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  excerpt: text("excerpt"),
  content: text("content").notNull().default(""),
  coverImageUrl: text("cover_image_url"),
  status: text("status").notNull().default("draft"), // draft | published | archived
  authorName: text("author_name"),
  /** Zeitpunkt der tatsächlichen Veröffentlichung. */
  publishedAt: timestamp("published_at", { withTimezone: true }),
  /** Geplanter Veröffentlichungszeitpunkt; NULL = keine Planung. */
  publishAt: timestamp("publish_at", { withTimezone: true }),
  metaTitle: text("meta_title"),
  metaDescription: text("meta_description"),
  readingTimeMinutes: integer("reading_time_minutes").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const blogPostCategories = pgTable(
  "blog_post_categories",
  {
    postId: bigint("post_id", { mode: "number" })
      .notNull()
      .references(() => blogPosts.id, { onDelete: "cascade" }),
    categoryId: bigint("category_id", { mode: "number" })
      .notNull()
      .references(() => blogCategories.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.postId, t.categoryId] })],
);
