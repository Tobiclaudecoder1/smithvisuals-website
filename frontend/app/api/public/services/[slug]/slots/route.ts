import { and, asc, eq, gte, lte, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { appointmentSlots, services } from "@/lib/db/schema/appointments";
import { getModuleConfig } from "@/lib/modules/module-store";
import { NextResponse, type NextRequest } from "next/server";

type RouteParams = {
  params: Promise<{ slug: string }>;
};

/** "2026-07-28T00:00:00" | "2026-07-28" -> "2026-07-28"; null if unparseable. */
function toDateOnly(value: string): string | null {
  const day = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(day) ? day : null;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const moduleConfig = await getModuleConfig();
  if (!moduleConfig.termine) {
    return NextResponse.json({ error: "Termine module is disabled" }, { status: 404 });
  }

  const { slug } = await params;
  const { searchParams } = request.nextUrl;
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  if (!from || !to) {
    return NextResponse.json(
      { error: "Query params 'from' and 'to' are required." },
      { status: 400 },
    );
  }

  // The slots table is day-based (slot_date DATE + start_time TIME), so the
  // caller's timestamp range collapses to a date range.
  const fromDay = toDateOnly(from);
  const toDay = toDateOnly(to);
  if (!fromDay || !toDay) {
    return NextResponse.json(
      { error: "Query params 'from' and 'to' must start with YYYY-MM-DD." },
      { status: 400 },
    );
  }

  // Public, unauthenticated: active services only (was RLS services_public_read).
  const [service] = await db
    .select({ id: services.id })
    .from(services)
    .where(and(eq(services.slug, slug), eq(services.isActive, true)))
    .limit(1);

  if (!service) {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }

  const slots = await db
    .select({
      id: appointmentSlots.id,
      // The client feeds these to `new Date(...)`, so recombine date + time.
      start_time: sql<string>`${appointmentSlots.slotDate} || 'T' || ${appointmentSlots.startTime}`,
      end_time: sql<string>`${appointmentSlots.slotDate} || 'T' || ${appointmentSlots.endTime}`,
      capacity: appointmentSlots.capacity,
      booked_count: appointmentSlots.bookedCount,
    })
    .from(appointmentSlots)
    .where(
      and(
        eq(appointmentSlots.serviceId, service.id),
        // was RLS appointment_slots_public_read
        eq(appointmentSlots.status, "available"),
        gte(appointmentSlots.slotDate, fromDay),
        lte(appointmentSlots.slotDate, toDay),
        // Only slots where capacity is not reached.
        lt(appointmentSlots.bookedCount, appointmentSlots.capacity),
      ),
    )
    .orderBy(asc(appointmentSlots.slotDate), asc(appointmentSlots.startTime));

  return NextResponse.json({ ok: true, data: slots.map((s) => ({ ...s, id: String(s.id) })) });
}
