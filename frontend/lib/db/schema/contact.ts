import { pgTable, bigint, text, integer, boolean, jsonb, timestamp, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";
import { sql } from "drizzle-orm";

export const contactFormTemplates = pgTable("contact_form_templates", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  key: text("key").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  submitLabel: text("submit_label").notNull().default("Anfrage senden"),
  successMessage: text("success_message").notNull().default("Danke! Wir melden uns schnellstmöglich bei dir."),
  fields: jsonb("fields").notNull().default([]),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  emailSettings: jsonb("email_settings"),
});

export const contactRequests = pgTable("contact_requests", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  requestId: text("request_id").notNull().default(sql`lower(substr(md5(((random())::text || (clock_timestamp())::text)), 1, 12))`),
  formTemplateId: bigint("form_template_id", { mode: "number" }).references(
    () => contactFormTemplates.id,
    { onDelete: "set null" },
  ),
  formKey: text("form_key").notNull(),
  userId: uuid("user_id").references(() => user.id, { onDelete: "set null" }), // was: references auth.users(id) on delete set null
  customerName: text("customer_name"),
  customerEmail: text("customer_email"),
  subject: text("subject"),
  status: text("status").notNull().default("open"), // open | in_progress | answered | closed
  payload: jsonb("payload").notNull().default({}),
  lastMessageAt: timestamp("last_message_at", { withTimezone: true }).notNull().defaultNow(),
  closedAt: timestamp("closed_at", { withTimezone: true }),
});

export const contactRequestMessages = pgTable("contact_request_messages", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  requestRowId: bigint("request_row_id", { mode: "number" })
    .notNull()
    .references(() => contactRequests.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  senderType: text("sender_type").notNull().default("user"), // user | admin | system
  senderUserId: uuid("sender_user_id").references(() => user.id, { onDelete: "set null" }), // was: references auth.users(id) on delete set null
  message: text("message").notNull(),
  isInternal: boolean("is_internal").notNull().default(false),
  meta: jsonb("meta").notNull().default({}),
});
