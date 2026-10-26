import { pgTable, uuid, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const qrCodes = pgTable("qr_codes", {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  createdBy: uuid("created_by").references(() => user.id, { onDelete: "set null" }), // was: references auth.users(id) on delete set null
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  description: text("description"),
  /**
   * Never existed in the legacy Supabase schema, but lib/qr-codes + the whole
   * admin QR UI (editor, batch create, list filter, campaign breakdown in the
   * analytics dashboard) read and write it. Added in Phase D rather than ripping
   * the feature out of five components.
   */
  campaign: text("campaign"),
  targetUrl: text("target_url").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  fgColor: text("fg_color").notNull().default("#000000"),
  bgColor: text("bg_color").notNull().default("#FFFFFF"),
  margin: integer("margin").notNull().default(2),
  errorCorrection: text("error_correction").notNull().default("M"), // L | M | Q | H
});

export const qrScans = pgTable("qr_scans", {
  id: uuid("id").primaryKey().defaultRandom(),
  qrCodeId: uuid("qr_code_id").notNull().references(() => qrCodes.id, { onDelete: "cascade" }),
  scannedAt: timestamp("scanned_at", { withTimezone: true }).notNull().defaultNow(),
  userAgent: text("user_agent"),
  referrerUrl: text("referrer_url"),
  referrerHost: text("referrer_host"),
  deviceType: text("device_type"),
  browser: text("browser"),
  os: text("os"),
});
