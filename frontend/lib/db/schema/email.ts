import { pgTable, serial, text, integer, timestamp } from "drizzle-orm/pg-core";

export const emailTemplates = pgTable("email_templates", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  html: text("html").notNull().default(""),
  category: text("category").notNull().default("layout"),
  description: text("description"),
  placeholders: text("placeholders").array(),
  sortOrder: integer("sort_order").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
