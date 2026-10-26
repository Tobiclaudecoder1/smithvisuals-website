import { pgTable, bigint, text, integer, boolean, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const testimonials = pgTable("testimonials", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  name: text("name").notNull(),
  role: text("role"),
  company: text("company"),
  avatarUrl: text("avatar_url"),
  content: text("content").notNull(),
  rating: integer("rating"),
  isFeatured: boolean("is_featured").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  source: text("source"),
  sourceUrl: text("source_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const reviews = pgTable("reviews", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  userId: uuid("user_id").references(() => user.id, { onDelete: "set null" }), // was: references auth.users(id) on delete set null (table was "reviews")
  name: text("name").notNull(),
  email: text("email"),
  avatarUrl: text("avatar_url"),
  title: text("title"),
  content: text("content").notNull(),
  rating: integer("rating").notNull().default(5),
  targetType: text("target_type").notNull().default("general"), // general | service | event | product | page
  targetId: text("target_id"),
  targetLabel: text("target_label"),
  status: text("status").notNull().default("pending"), // pending | approved | rejected
  adminNote: text("admin_note"),
  isFeatured: boolean("is_featured").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
