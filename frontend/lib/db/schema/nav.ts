import { pgTable, bigint, text, integer, boolean, jsonb, timestamp } from "drizzle-orm/pg-core";
import type { AnyPgColumn } from "drizzle-orm/pg-core";

export const navItems = pgTable("nav_items", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  href: text("href"),
  parentId: bigint("parent_id", { mode: "number" }).references((): AnyPgColumn => navItems.id, {
    onDelete: "cascade",
  }),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
  scopes: text("scopes").array().notNull().default(["default"]),
  opensNewTab: boolean("opens_new_tab").notNull().default(false),
  iconName: text("icon_name"),
  badge: text("badge"),
  /** Legacy EN overrides, predate the generic labels/badges i18n maps. */
  labelEn: text("label_en"),
  badgeEn: text("badge_en"),
  labels: jsonb("labels").notNull().default({}),
  badges: jsonb("badges").notNull().default({}),
  description: text("description"),
  descriptions: jsonb("descriptions").notNull().default({}),
  imageUrl: text("image_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
