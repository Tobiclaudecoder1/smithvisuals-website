import { pgTable, bigint, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";

/**
 * Server-seitige 301/302-Weiterleitungen, gepflegt unter /admin/redirects.
 *
 * `source` ist ein Pfad inklusive führendem Slash, ohne Host und ohne Query
 * (`/alte-seite`), `destination` entweder ein Pfad oder eine absolute URL.
 * Die erlaubten Statuscodes (301/302/307/308) sichert ein CHECK-Constraint aus
 * der Custom-Migration 0011 ab — Drizzle leitet CHECKs nicht ab.
 */
export const redirects = pgTable("redirects", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  source: text("source").notNull().unique(),
  destination: text("destination").notNull(),
  statusCode: integer("status_code").notNull().default(301),
  isActive: boolean("is_active").notNull().default(true),
  hitCount: integer("hit_count").notNull().default(0),
  lastHitAt: timestamp("last_hit_at", { withTimezone: true }),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});
// Kein Index auf is_active — der Lookup läuft immer über den
// UNIQUE-Index auf source und filtert is_active auf der einen gefundenen Zeile.
