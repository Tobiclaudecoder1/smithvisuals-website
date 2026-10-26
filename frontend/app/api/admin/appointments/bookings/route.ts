import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getBookings, createBooking } from "@/lib/appointments/repository";


export async function GET(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const serviceId = url.searchParams.get("service_id") ?? undefined;
  const status = url.searchParams.get("status") ?? undefined;
  const dateFrom = url.searchParams.get("date_from") ?? undefined;
  const dateTo = url.searchParams.get("date_to") ?? undefined;

  try {
    const bookings = await getBookings({
      service_id: serviceId,
      status,
      date_from: dateFrom,
      date_to: dateTo,
    });
    return NextResponse.json({ ok: true, bookings });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch bookings";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const booking = await createBooking(body);
    return NextResponse.json({ ok: true, booking }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create booking";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
