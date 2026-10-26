import { pgTable, serial, text, integer, boolean, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

/** Missing entirely from the stale setup.sql dump — see 20260405200000_newsletter_categories.sql. */
export const newsletterCategories = pgTable("newsletter_categories", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Missing entirely from the stale setup.sql dump — see 20260405200001_newsletter_subscribers.sql. */
export const newsletterSubscribers = pgTable("newsletter_subscribers", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  userId: uuid("user_id").references(() => user.id, { onDelete: "set null" }), // was: references auth.users(id) on delete set null
  categories: text("categories").array().notNull().default([]),
  status: text("status").notNull().default("active"), // active | unsubscribed | bounced
  source: text("source"),
  subscribedAt: timestamp("subscribed_at", { withTimezone: true }).notNull().defaultNow(),
  unsubscribedAt: timestamp("unsubscribed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Missing entirely from the stale setup.sql dump — see 20260405200002_newsletter_campaigns.sql. */
export const newsletterCampaigns = pgTable("newsletter_campaigns", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  subject: text("subject").notNull(),
  previewText: text("preview_text"),
  bodyHtml: text("body_html").notNull().default(""),
  bodyText: text("body_text"),
  categories: text("categories").array().notNull().default([]),
  status: text("status").notNull().default("draft"), // draft | scheduled | sending | sent | cancelled
  scheduledAt: timestamp("scheduled_at", { withTimezone: true }),
  sentAt: timestamp("sent_at", { withTimezone: true }),
  sentCount: integer("sent_count").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
