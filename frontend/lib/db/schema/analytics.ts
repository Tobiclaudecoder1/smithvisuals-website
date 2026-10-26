import { pgTable, bigint, text, timestamp } from "drizzle-orm/pg-core";

export const pageViewEvents = pgTable("page_view_events", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  routeGroup: text("route_group").notNull().default("default"), // default | landing | admin | other
  path: text("path").notNull(),
  query: text("query"),
  pageTitle: text("page_title"),
  referrerUrl: text("referrer_url"),
  referrerHost: text("referrer_host"),
  utmSource: text("utm_source"),
  utmMedium: text("utm_medium"),
  utmCampaign: text("utm_campaign"),
  utmTerm: text("utm_term"),
  utmContent: text("utm_content"),
  sessionId: text("session_id"),
  visitorId: text("visitor_id"),
  userAgent: text("user_agent"),
  deviceType: text("device_type"),
  browser: text("browser"),
  os: text("os"),
});
