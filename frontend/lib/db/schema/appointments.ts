import { sql } from "drizzle-orm";
import { pgTable, bigint, text, integer, boolean, timestamp, date, time, uuid, index, uniqueIndex } from "drizzle-orm/pg-core";
import { user } from "./auth";

export const services = pgTable("services", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  durationMinutes: integer("duration_minutes").notNull().default(60),
  priceCents: integer("price_cents"),
  priceLabel: text("price_label"),
  location: text("location"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  // none | key_only | registered_users — the three the public booking route
  // enforces. Validated in lib/appointments/repository.ts (plain text column,
  // so the DB does not do it for us).
  authRequirement: text("auth_requirement").notNull().default("none"),
  bookingNumberRequired: boolean("booking_number_required").notNull().default(false),
  maxPerSlot: integer("max_per_slot").notNull().default(1),
});

export const appointmentSlots = pgTable("appointment_slots", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  serviceId: bigint("service_id", { mode: "number" })
    .notNull()
    .references(() => services.id, { onDelete: "cascade" }),
  slotDate: date("slot_date").notNull(),
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
  capacity: integer("capacity").notNull().default(1),
  bookedCount: integer("booked_count").notNull().default(0),
  status: text("status").notNull().default("available"), // available | full | cancelled | blocked
  locationOverride: text("location_override"),
  notes: text("notes"),
});

export const bookings = pgTable("bookings", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  slotId: bigint("slot_id", { mode: "number" })
    .notNull()
    .references(() => appointmentSlots.id, { onDelete: "cascade" }),
  serviceId: bigint("service_id", { mode: "number" })
    .notNull()
    .references(() => services.id, { onDelete: "cascade" }),
  userId: uuid("user_id").references(() => user.id, { onDelete: "set null" }), // was: references auth.users(id) on delete set null (table was "bookings")
  email: text("email").notNull(),
  name: text("name").notNull().default(""),
  bookingNumber: text("booking_number"),
  inviteKey: text("invite_key"),
  status: text("status").notNull().default("confirmed"), // confirmed | cancelled | no_show | completed
  notes: text("notes"),
});

export const bookingNumbers = pgTable("booking_numbers", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  code: text("code").notNull().unique(),
  serviceId: bigint("service_id", { mode: "number" }).references(() => services.id, {
    onDelete: "set null",
  }),
  assignedEmail: text("assigned_email"),
  isUsed: boolean("is_used").notNull().default(false),
  usedAt: timestamp("used_at", { withTimezone: true }),
});

export const inviteKeys = pgTable("invite_keys", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  keyCode: text("key_code")
    .notNull()
    .unique()
    .default(sql`(gen_random_uuid())::text`),
  serviceId: bigint("service_id", { mode: "number" }).references(() => services.id, {
    onDelete: "set null",
  }),
  assignedEmail: text("assigned_email"),
  maxUses: integer("max_uses").notNull().default(1),
  useCount: integer("use_count").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  isActive: boolean("is_active").notNull().default(true),
});

export const rateLimits = pgTable(
  "rate_limits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ip: text("ip").notNull(),
    route: text("route").notNull(),
    attempts: integer("attempts").notNull().default(1),
    windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
    blockedUntil: timestamp("blocked_until", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  // Both existed in the legacy schema and were missing here; the unique one is
  // load-bearing — lib/security/rate-limit.ts upserts ON CONFLICT (ip, route).
  (t) => [
    uniqueIndex("idx_rate_limits_ip_route").on(t.ip, t.route),
    index("idx_rate_limits_ip").on(t.ip),
  ],
);
