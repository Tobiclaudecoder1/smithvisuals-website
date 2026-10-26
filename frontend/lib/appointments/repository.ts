import { and, asc, desc, eq, gte, lte, type SQL } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  appointmentSlots,
  bookingNumbers,
  bookings as bookingsTable,
  inviteKeys,
  services as servicesTable,
} from "@/lib/db/schema";
import { AUTH_REQUIREMENTS } from "./types";
import type {
  AuthRequirement,
  ServiceRow,
  SlotRow,
  BookingRow,
  BookingNumberRow,
  InviteKeyRow,
} from "./types";

/**
 * The pre-Drizzle version of this file queried `appointment_services`,
 * `appointment_bookings`, `appointment_booking_numbers` and
 * `appointment_invite_keys` — none of which ever existed, not even in the legacy
 * Supabase project. The real tables are `services`, `bookings`,
 * `booking_numbers`, `invite_keys` and a few column names differ. The `to*Row`
 * mappers below bridge the real schema to the row shapes the API routes and
 * admin components already consume, so nothing outside this file changes.
 *
 * Authorization: every caller is an `/api/admin/**` route behind
 * `requireAdminApiAuth()`, and the old code used the service-role client, so RLS
 * was already bypassed. A 1:1 query swap is safe here.
 */

type Row<T> = T extends { $inferSelect: infer S } ? S : never;

const iso = (d: Date) => d.toISOString();
const isoOrNull = (d: Date | null) => (d ? d.toISOString() : null);

function toServiceRow(r: Row<typeof servicesTable>): ServiceRow {
  return {
    id: String(r.id),
    name: r.name,
    slug: r.slug,
    description: r.description,
    duration_minutes: r.durationMinutes,
    price_cents: r.priceCents,
    location: r.location,
    auth_requirement: r.authRequirement as ServiceRow["auth_requirement"],
    booking_number_required: r.bookingNumberRequired,
    max_per_slot: r.maxPerSlot,
    active: r.isActive,
    created_at: iso(r.createdAt),
    updated_at: iso(r.updatedAt),
  };
}

function toSlotRow(r: Row<typeof appointmentSlots>): SlotRow {
  return {
    id: String(r.id),
    service_id: String(r.serviceId),
    date: r.slotDate,
    start_time: r.startTime,
    end_time: r.endTime,
    capacity: r.capacity,
    booked_count: r.bookedCount,
    status: r.status as SlotRow["status"],
    created_at: iso(r.createdAt),
    updated_at: iso(r.updatedAt),
  };
}

function toBookingRow(r: Row<typeof bookingsTable>): BookingRow {
  return {
    id: String(r.id),
    slot_id: String(r.slotId),
    service_id: String(r.serviceId),
    user_id: r.userId,
    guest_name: r.name || null,
    guest_email: r.email || null,
    // The DB stores the redeemed code/key itself, not an FK id.
    booking_number_id: r.bookingNumber,
    invite_key_id: r.inviteKey,
    status: r.status as BookingRow["status"],
    notes: r.notes,
    created_at: iso(r.createdAt),
    updated_at: iso(r.updatedAt),
  };
}

function toBookingNumberRow(r: Row<typeof bookingNumbers>): BookingNumberRow {
  return {
    id: String(r.id),
    code: r.code,
    service_id: r.serviceId === null ? null : String(r.serviceId),
    used: r.isUsed,
    // Booking_numbers has no back-reference column (only used_at).
    // Always null; add a used_by_booking_id column if the admin UI ever shows it.
    used_by_booking_id: null,
    created_at: iso(r.createdAt),
  };
}

function toInviteKeyRow(r: Row<typeof inviteKeys>): InviteKeyRow {
  return {
    id: String(r.id),
    key: r.keyCode,
    service_id: r.serviceId === null ? null : String(r.serviceId),
    email: r.assignedEmail,
    max_uses: r.maxUses,
    use_count: r.useCount,
    active: r.isActive,
    expires_at: isoOrNull(r.expiresAt),
    created_at: iso(r.createdAt),
  };
}

/** Drop keys whose value is `undefined` so partial updates stay partial. */
function defined<T extends Record<string, unknown>>(patch: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(patch).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}

// --------------- Services ---------------

export async function getServices(): Promise<ServiceRow[]> {
  const rows = await db.select().from(servicesTable).orderBy(asc(servicesTable.name));
  return rows.map(toServiceRow);
}

export async function getServiceById(id: string): Promise<ServiceRow | null> {
  const numericId = Number(id);
  if (!Number.isFinite(numericId)) return null;
  const [row] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.id, numericId))
    .limit(1);
  return row ? toServiceRow(row) : null;
}

export async function getServiceBySlug(slug: string): Promise<ServiceRow | null> {
  const [row] = await db
    .select()
    .from(servicesTable)
    .where(eq(servicesTable.slug, slug))
    .limit(1);
  return row ? toServiceRow(row) : null;
}

/**
 * The admin API passes the request body through untouched, so this is the only
 * place that keeps an unknown mode out of the column. A value the public
 * booking route does not branch on silently means "no auth at all".
 */
function assertAuthRequirement(value: unknown): AuthRequirement {
  if (!AUTH_REQUIREMENTS.includes(value as AuthRequirement)) {
    throw new Error(
      `Invalid auth_requirement "${String(value)}" (expected one of: ${AUTH_REQUIREMENTS.join(", ")}).`,
    );
  }
  return value as AuthRequirement;
}

export async function createService(
  service: Omit<ServiceRow, "id" | "created_at" | "updated_at">,
): Promise<ServiceRow> {
  const [row] = await db
    .insert(servicesTable)
    .values({
      name: service.name,
      slug: service.slug,
      description: service.description,
      durationMinutes: service.duration_minutes,
      priceCents: service.price_cents,
      location: service.location,
      authRequirement: assertAuthRequirement(service.auth_requirement),
      bookingNumberRequired: service.booking_number_required,
      maxPerSlot: service.max_per_slot,
      isActive: service.active,
    })
    .returning();
  return toServiceRow(row);
}

export async function updateService(
  id: string,
  updates: Partial<Omit<ServiceRow, "id" | "created_at" | "updated_at">>,
): Promise<ServiceRow> {
  const [row] = await db
    .update(servicesTable)
    .set({
      ...defined({
        name: updates.name,
        slug: updates.slug,
        description: updates.description,
        durationMinutes: updates.duration_minutes,
        priceCents: updates.price_cents,
        location: updates.location,
        authRequirement:
          updates.auth_requirement === undefined
            ? undefined
            : assertAuthRequirement(updates.auth_requirement),
        bookingNumberRequired: updates.booking_number_required,
        maxPerSlot: updates.max_per_slot,
        isActive: updates.active,
      }),
      updatedAt: new Date(),
    })
    .where(eq(servicesTable.id, Number(id)))
    .returning();
  if (!row) throw new Error(`Service ${id} not found`);
  return toServiceRow(row);
}

export async function deleteService(id: string): Promise<void> {
  await db.delete(servicesTable).where(eq(servicesTable.id, Number(id)));
}

// --------------- Slots ---------------

export async function getSlots(
  serviceId?: string,
  dateRange?: { from: string; to: string },
): Promise<SlotRow[]> {
  const filters: SQL[] = [];
  if (serviceId) filters.push(eq(appointmentSlots.serviceId, Number(serviceId)));
  if (dateRange) {
    filters.push(gte(appointmentSlots.slotDate, dateRange.from));
    filters.push(lte(appointmentSlots.slotDate, dateRange.to));
  }

  const rows = await db
    .select()
    .from(appointmentSlots)
    .where(filters.length ? and(...filters) : undefined)
    .orderBy(asc(appointmentSlots.slotDate), asc(appointmentSlots.startTime));
  return rows.map(toSlotRow);
}

export async function createSlots(
  slots: Omit<SlotRow, "id" | "booked_count" | "created_at" | "updated_at">[],
): Promise<SlotRow[]> {
  if (slots.length === 0) return [];
  const rows = await db
    .insert(appointmentSlots)
    .values(
      slots.map((s) => ({
        serviceId: Number(s.service_id),
        slotDate: s.date,
        startTime: s.start_time,
        endTime: s.end_time,
        capacity: s.capacity,
        status: s.status,
      })),
    )
    .returning();
  return rows.map(toSlotRow);
}

export async function updateSlot(
  id: string,
  updates: Partial<Omit<SlotRow, "id" | "created_at" | "updated_at">>,
): Promise<SlotRow> {
  const [row] = await db
    .update(appointmentSlots)
    .set({
      ...defined({
        serviceId: updates.service_id === undefined ? undefined : Number(updates.service_id),
        slotDate: updates.date,
        startTime: updates.start_time,
        endTime: updates.end_time,
        capacity: updates.capacity,
        bookedCount: updates.booked_count,
        status: updates.status,
      }),
      updatedAt: new Date(),
    })
    .where(eq(appointmentSlots.id, Number(id)))
    .returning();
  if (!row) throw new Error(`Slot ${id} not found`);
  return toSlotRow(row);
}

export async function deleteSlot(id: string): Promise<void> {
  await db.delete(appointmentSlots).where(eq(appointmentSlots.id, Number(id)));
}

// --------------- Bookings ---------------

export async function getBookings(filters?: {
  service_id?: string;
  status?: string;
  date_from?: string;
  date_to?: string;
}): Promise<(BookingRow & { slot?: SlotRow })[]> {
  const where: SQL[] = [];
  if (filters?.service_id) where.push(eq(bookingsTable.serviceId, Number(filters.service_id)));
  if (filters?.status) where.push(eq(bookingsTable.status, filters.status));
  // The Supabase version accepted date_from/date_to and silently ignored them;
  // the admin UI does send them, so they now filter on the joined slot date.
  if (filters?.date_from) where.push(gte(appointmentSlots.slotDate, filters.date_from));
  if (filters?.date_to) where.push(lte(appointmentSlots.slotDate, filters.date_to));

  const rows = await db
    .select({ booking: bookingsTable, slot: appointmentSlots })
    .from(bookingsTable)
    .leftJoin(appointmentSlots, eq(appointmentSlots.id, bookingsTable.slotId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(desc(bookingsTable.createdAt));

  return rows.map(({ booking, slot }) => ({
    ...toBookingRow(booking),
    slot: slot ? toSlotRow(slot) : undefined,
  }));
}

export async function createBooking(
  booking: Omit<BookingRow, "id" | "created_at" | "updated_at">,
): Promise<BookingRow> {
  const [row] = await db
    .insert(bookingsTable)
    .values({
      slotId: Number(booking.slot_id),
      serviceId: Number(booking.service_id),
      userId: booking.user_id,
      // Both columns are NOT NULL in the DB; the row shape allows null.
      email: booking.guest_email ?? "",
      name: booking.guest_name ?? "",
      bookingNumber: booking.booking_number_id,
      inviteKey: booking.invite_key_id,
      status: booking.status,
      notes: booking.notes,
    })
    .returning();
  return toBookingRow(row);
}

export async function updateBooking(
  id: string,
  updates: Partial<Omit<BookingRow, "id" | "created_at" | "updated_at">>,
): Promise<BookingRow> {
  const [row] = await db
    .update(bookingsTable)
    .set({
      ...defined({
        slotId: updates.slot_id === undefined ? undefined : Number(updates.slot_id),
        serviceId: updates.service_id === undefined ? undefined : Number(updates.service_id),
        userId: updates.user_id,
        email: updates.guest_email === undefined ? undefined : updates.guest_email ?? "",
        name: updates.guest_name === undefined ? undefined : updates.guest_name ?? "",
        bookingNumber: updates.booking_number_id,
        inviteKey: updates.invite_key_id,
        status: updates.status,
        notes: updates.notes,
      }),
      updatedAt: new Date(),
    })
    .where(eq(bookingsTable.id, Number(id)))
    .returning();
  if (!row) throw new Error(`Booking ${id} not found`);
  return toBookingRow(row);
}

export async function deleteBooking(id: string): Promise<void> {
  await db.delete(bookingsTable).where(eq(bookingsTable.id, Number(id)));
}

// --------------- Booking Numbers ---------------

export async function getBookingNumbers(serviceId?: string): Promise<BookingNumberRow[]> {
  const rows = await db
    .select()
    .from(bookingNumbers)
    .where(serviceId ? eq(bookingNumbers.serviceId, Number(serviceId)) : undefined)
    .orderBy(desc(bookingNumbers.createdAt));
  return rows.map(toBookingNumberRow);
}

export async function generateBookingNumbers(
  count: number,
  serviceId?: string,
): Promise<BookingNumberRow[]> {
  if (count <= 0) return [];
  const rows = await db
    .insert(bookingNumbers)
    .values(
      Array.from({ length: count }, () => ({
        code: generateCode(),
        serviceId: serviceId ? Number(serviceId) : null,
        isUsed: false,
      })),
    )
    .returning();
  return rows.map(toBookingNumberRow);
}

export async function markBookingNumberUsed(
  id: string,
  bookingId: string,
): Promise<void> {
  // BookingId is unused — no back-reference column exists (see
  // toBookingNumberRow). Kept in the signature so callers don't change.
  void bookingId;
  await db
    .update(bookingNumbers)
    .set({ isUsed: true, usedAt: new Date() })
    .where(eq(bookingNumbers.id, Number(id)));
}

// --------------- Invite Keys ---------------

export async function getInviteKeys(): Promise<InviteKeyRow[]> {
  const rows = await db.select().from(inviteKeys).orderBy(desc(inviteKeys.createdAt));
  return rows.map(toInviteKeyRow);
}

export async function createInviteKey(
  key: Omit<InviteKeyRow, "id" | "use_count" | "created_at">,
): Promise<InviteKeyRow> {
  const [row] = await db
    .insert(inviteKeys)
    .values({
      ...defined({
        keyCode: key.key || undefined, // DB default: gen_random_uuid()::text
        maxUses: key.max_uses,
        isActive: key.active,
      }),
      serviceId: key.service_id ? Number(key.service_id) : null,
      assignedEmail: key.email,
      expiresAt: key.expires_at ? new Date(key.expires_at) : null,
    })
    .returning();
  return toInviteKeyRow(row);
}

export async function deactivateInviteKey(id: string): Promise<void> {
  await db
    .update(inviteKeys)
    .set({ isActive: false })
    .where(eq(inviteKeys.id, Number(id)));
}

// --------------- Helpers ---------------

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 8; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}
