import { pgTable, bigint, text, boolean, timestamp } from "drizzle-orm/pg-core";

export const legalPages = pgTable("legal_pages", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  titleDe: text("title_de").notNull().default(""),
  titleEn: text("title_en").notNull().default(""),
  contentDe: text("content_de").notNull().default(""),
  contentEn: text("content_en").notNull().default(""),
  isActiveDe: boolean("is_active_de").notNull().default(true),
  isActiveEn: boolean("is_active_en").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
