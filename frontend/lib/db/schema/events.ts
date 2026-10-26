import { pgTable, bigint, text, integer, boolean, jsonb, timestamp, date, time, uuid } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const events = pgTable("events", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  name: text("name").notNull(),
  slug: text("slug").notNull(),
  description: text("description"),
  imageUrl: text("image_url"),
  eventDate: date("event_date").notNull(),
  eventTime: time("event_time"),
  eventEndDate: date("event_end_date"),
  eventEndTime: time("event_end_time"),
  location: text("location"),
  registrationType: text("registration_type").notNull().default("participant"), // participant | spectator | both
  maxParticipants: integer("max_participants"),
  maxSpectators: integer("max_spectators"),
  registrationOpen: boolean("registration_open").notNull().default(true),
  registrationDeadline: timestamp("registration_deadline", { withTimezone: true }),
  requiresPayment: boolean("requires_payment").notNull().default(false),
  priceCents: integer("price_cents"),
  priceLabel: text("price_label"),
  currency: text("currency").notNull().default("EUR"),
  isActive: boolean("is_active").notNull().default(true),
  isFeatured: boolean("is_featured").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  meta: jsonb("meta"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const eventInfoFields = pgTable("event_info_fields", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  eventId: bigint("event_id", { mode: "number" })
    .notNull()
    .references(() => events.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  value: text("value").notNull().default(""),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const eventRegistrations = pgTable("event_registrations", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  eventId: bigint("event_id", { mode: "number" })
    .notNull()
    .references(() => events.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => user.id, { onDelete: "set null" }), // was: references auth.users(id) on delete set null
  email: text("email").notNull(),
  name: text("name").notNull().default(""),
  role: text("role").notNull().default("participant"), // participant | spectator
  status: text("status").notNull().default("registered"), // registered | confirmed | cancelled | waitlist
  paymentStatus: text("payment_status").notNull().default("free"), // free | pending | paid | refunded
  paymentRef: text("payment_ref"),
  paymentAmountCents: integer("payment_amount_cents"),
  notes: text("notes"),
  /** Added by 20260405120000_event_registration_fields.sql, missing from setup.sql. */
  formData: jsonb("form_data"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Missing entirely from the stale setup.sql dump — see 20260405120000_event_registration_fields.sql. */
export const eventRegistrationFormFields = pgTable("event_registration_form_fields", {
  id: uuid("id").primaryKey().defaultRandom(),
  eventId: bigint("event_id", { mode: "number" })
    .notNull()
    .references(() => events.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  fieldType: text("field_type").notNull().default("text"), // text | textarea | select | checkbox | number
  options: jsonb("options"),
  required: boolean("required").notNull().default(false),
  sortOrder: integer("sort_order").notNull().default(0),
  placeholder: text("placeholder"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  /** Added by 20260405130000_event_field_option_capacities.sql. */
  optionCapacities: jsonb("option_capacities"),
});
