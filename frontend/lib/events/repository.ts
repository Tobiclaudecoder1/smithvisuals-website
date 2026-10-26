import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  events,
  eventInfoFields,
  eventRegistrations,
  eventRegistrationFormFields,
} from "@/lib/db/schema";
import { toCols, toRow, toRows } from "@/lib/db/rows";
import type {
  EventRow,
  EventInfoFieldRow,
  EventRegistrationRow,
  EventRegistrationFormField,
} from "./types";

// Ids are bigint columns. The row types say `string` (a leftover from the
// PostgREST days — int8 actually arrived as a number), and callers round-trip
// them through JSON/URLs, so coerce at the boundary.
const num = (id: string | number) => Number(id);

/**
 * `db`, or the transaction handle `db.transaction()` hands its callback. The
 * capacity check for a registration is a read-then-insert, which is only
 * race-free when the reads and the insert run on the SAME connection inside one
 * transaction — hence the optional `conn` on the three functions below.
 */
export type Conn = typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0];

// --------------- Events ---------------

export async function getEvents(): Promise<EventRow[]> {
  const rows = await db.select().from(events).orderBy(asc(events.eventDate));
  return toRows<EventRow>(rows);
}

export async function getActiveEvents(): Promise<EventRow[]> {
  const rows = await db
    .select()
    .from(events)
    .where(eq(events.isActive, true))
    .orderBy(asc(events.eventDate));
  return toRows<EventRow>(rows);
}

export async function getEventBySlug(slug: string): Promise<EventRow | null> {
  const [row] = await db.select().from(events).where(eq(events.slug, slug)).limit(1);
  return row ? toRow<EventRow>(row) : null;
}

export async function getEventById(id: string): Promise<EventRow | null> {
  const [row] = await db.select().from(events).where(eq(events.id, num(id))).limit(1);
  return row ? toRow<EventRow>(row) : null;
}

export async function createEvent(
  event: Omit<EventRow, "id" | "created_at" | "updated_at">,
): Promise<EventRow> {
  const [row] = await db
    .insert(events)
    .values(toCols(events, event) as typeof events.$inferInsert)
    .returning();
  return toRow<EventRow>(row);
}

export async function updateEvent(
  id: string,
  updates: Partial<Omit<EventRow, "id" | "created_at" | "updated_at">>,
): Promise<EventRow> {
  const [row] = await db
    .update(events)
    .set({ ...toCols(events, updates), updatedAt: new Date() })
    .where(eq(events.id, num(id)))
    .returning();
  if (!row) throw new Error(`Event ${id} not found`);
  return toRow<EventRow>(row);
}

export async function deleteEvent(id: string): Promise<void> {
  await db.delete(events).where(eq(events.id, num(id)));
}

// --------------- Event Info Fields ---------------

export async function getEventInfoFields(eventId: string): Promise<EventInfoFieldRow[]> {
  const rows = await db
    .select()
    .from(eventInfoFields)
    .where(eq(eventInfoFields.eventId, num(eventId)))
    .orderBy(asc(eventInfoFields.sortOrder));
  return toRows<EventInfoFieldRow>(rows);
}

export async function setEventInfoFields(
  eventId: string,
  fields: Array<{ label: string; value: string; sort_order: number }>,
): Promise<EventInfoFieldRow[]> {
  // Delete existing fields, then insert new ones
  await db.delete(eventInfoFields).where(eq(eventInfoFields.eventId, num(eventId)));

  if (fields.length === 0) return [];

  const rows = await db
    .insert(eventInfoFields)
    .values(
      fields.map(
        (f) =>
          ({
            ...toCols(eventInfoFields, f),
            eventId: num(eventId),
          }) as typeof eventInfoFields.$inferInsert,
      ),
    )
    .returning();
  return toRows<EventInfoFieldRow>(rows);
}

// --------------- Event Registration Form Fields ---------------

export async function getEventRegistrationFormFields(
  eventId: string,
): Promise<EventRegistrationFormField[]> {
  const rows = await db
    .select()
    .from(eventRegistrationFormFields)
    .where(eq(eventRegistrationFormFields.eventId, num(eventId)))
    .orderBy(asc(eventRegistrationFormFields.sortOrder));
  return toRows<EventRegistrationFormField>(rows);
}

export async function setEventRegistrationFormFields(
  eventId: string,
  fields: Array<{
    label: string;
    field_type: string;
    options: string[] | null;
    option_capacities?: Record<string, number> | null;
    required: boolean;
    sort_order: number;
    placeholder: string | null;
  }>,
): Promise<EventRegistrationFormField[]> {
  // Delete existing fields, then insert new ones
  await db
    .delete(eventRegistrationFormFields)
    .where(eq(eventRegistrationFormFields.eventId, num(eventId)));

  if (fields.length === 0) return [];

  const rows = await db
    .insert(eventRegistrationFormFields)
    .values(
      fields.map(
        (f) =>
          ({
            ...toCols(eventRegistrationFormFields, f),
            eventId: num(eventId),
          }) as typeof eventRegistrationFormFields.$inferInsert,
      ),
    )
    .returning();
  return toRows<EventRegistrationFormField>(rows);
}

// --------------- Event Registrations ---------------

export async function getEventRegistrations(
  eventId: string,
  filters?: { role?: string; status?: string },
): Promise<EventRegistrationRow[]> {
  const rows = await db
    .select()
    .from(eventRegistrations)
    .where(
      and(
        eq(eventRegistrations.eventId, num(eventId)),
        filters?.role ? eq(eventRegistrations.role, filters.role) : undefined,
        filters?.status ? eq(eventRegistrations.status, filters.status) : undefined,
      ),
    )
    .orderBy(desc(eventRegistrations.createdAt));
  return toRows<EventRegistrationRow>(rows);
}

export async function getEventRegistrationById(
  id: string,
): Promise<EventRegistrationRow | null> {
  const [row] = await db
    .select()
    .from(eventRegistrations)
    .where(eq(eventRegistrations.id, num(id)))
    .limit(1);
  return row ? toRow<EventRegistrationRow>(row) : null;
}

export async function createEventRegistration(
  registration: Omit<EventRegistrationRow, "id" | "created_at" | "updated_at">,
  conn: Conn = db,
): Promise<EventRegistrationRow> {
  const [row] = await conn
    .insert(eventRegistrations)
    .values(toCols(eventRegistrations, registration) as typeof eventRegistrations.$inferInsert)
    .returning();
  return toRow<EventRegistrationRow>(row);
}

export async function updateEventRegistration(
  id: string,
  updates: Partial<Omit<EventRegistrationRow, "id" | "created_at" | "updated_at">>,
): Promise<EventRegistrationRow> {
  const [row] = await db
    .update(eventRegistrations)
    .set({ ...toCols(eventRegistrations, updates), updatedAt: new Date() })
    .where(eq(eventRegistrations.id, num(id)))
    .returning();
  if (!row) throw new Error(`Registration ${id} not found`);
  return toRow<EventRegistrationRow>(row);
}

export async function deleteEventRegistration(id: string): Promise<void> {
  await db.delete(eventRegistrations).where(eq(eventRegistrations.id, num(id)));
}

/**
 * Take the event's row lock so the capacity check that follows cannot be
 * overtaken. READ COMMITTED lets two concurrent registrations both read
 * "4 of 5 taken" and both insert; this serialises every registration for one
 * event behind the same row. Only call inside a transaction.
 *
 * One lock per event, so registrations for one event go through one
 * at a time. That is the point, and an event fills at human speed. Swap for a
 * counter column + conditional UPDATE (as the booking route does with
 * `booked_count`) if a single event ever needs concurrent throughput.
 */
export async function lockEventForRegistration(conn: Conn, eventId: string): Promise<void> {
  await conn
    .select({ id: events.id })
    .from(events)
    .where(eq(events.id, num(eventId)))
    .for("update");
}

export async function getRegistrationCounts(
  eventId: string,
  conn: Conn = db,
): Promise<{
  participants: number;
  spectators: number;
}> {
  const rows = await conn
    .select({ role: eventRegistrations.role })
    .from(eventRegistrations)
    .where(
      and(
        eq(eventRegistrations.eventId, num(eventId)),
        inArray(eventRegistrations.status, ["registered", "confirmed"]),
      ),
    );
  return {
    participants: rows.filter((r) => r.role === "participant").length,
    spectators: rows.filter((r) => r.role === "spectator").length,
  };
}

/**
 * Count active (registered + confirmed) registrations where a specific form field
 * equals a specific option value. Used for per-option capacity enforcement.
 */
export async function countRegistrationsByFieldOption(
  eventId: string,
  fieldLabel: string,
  optionValue: string,
  conn: Conn = db,
): Promise<number> {
  const [row] = await conn
    .select({ count: sql<number>`count(*)::int` })
    .from(eventRegistrations)
    .where(
      and(
        eq(eventRegistrations.eventId, num(eventId)),
        inArray(eventRegistrations.status, ["registered", "confirmed"]),
        // fieldLabel/optionValue are bound parameters, not interpolated SQL.
        sql`${eventRegistrations.formData} ->> ${fieldLabel} = ${optionValue}`,
      ),
    );
  return row?.count ?? 0;
}
