import { pgTable, bigint, text, jsonb, timestamp, date, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { sql } from "drizzle-orm";
import { contactRequests } from "./contact";

export const userProfiles = pgTable("user_profiles", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  userId: uuid("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }), // was: references auth.users(id) on delete CASCADE
  fullName: text("full_name"),
  gender: text("gender"), // male | female | diverse | prefer_not_to_say
  birthdate: date("birthdate"),
  phone: text("phone"),
  city: text("city"),
  country: text("country"),
  occupation: text("occupation"),
  notes: text("notes"),
});

export const bugs = pgTable("bugs", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  title: text("title").notNull(),
  description: text("description"),
  screenshotUrl: text("screenshot_url"),
  goal: text("goal"),
  priority: text("priority").notNull().default("medium"), // low | medium | high | critical
  status: text("status").notNull().default("open"), // open | in_progress | resolved | closed | wont_fix
  pageUrl: text("page_url"),
  browser: text("browser"),
  reportedBy: uuid("reported_by").references(() => user.id, { onDelete: "set null" }), // was: references auth.users(id) on delete set null
  assignedTo: uuid("assigned_to").references(() => user.id, { onDelete: "set null" }), // was: references auth.users(id) on delete set null
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const bugComments = pgTable("bug_comments", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  bugId: bigint("bug_id", { mode: "number" })
    .notNull()
    .references(() => bugs.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => user.id, { onDelete: "set null" }), // was: references auth.users(id) on delete set null
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Cross-feature message-link tracker (kcal_calc | contact_form | booking | page). Usage unclear post de-brand — verify in Phase D. */
export const adminMessageRefs = pgTable("admin_message_refs", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  refCode: text("ref_code").notNull().unique().default(sql`(gen_random_uuid())::text`),
  contactRequestId: bigint("contact_request_id", { mode: "number" }).references(
    () => contactRequests.id,
    { onDelete: "set null" },
  ),
  targetType: text("target_type").notNull(),
  targetUrl: text("target_url").notNull(),
  recipientEmail: text("recipient_email"),
  recipientUserId: uuid("recipient_user_id").references(() => user.id, { onDelete: "set null" }), // was: references auth.users(id) on delete set null
  meta: jsonb("meta").notNull().default({}),
});
