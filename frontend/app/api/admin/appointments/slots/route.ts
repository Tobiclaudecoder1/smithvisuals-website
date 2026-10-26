import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getSlots, createSlots } from "@/lib/appointments/repository";


export async function GET(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const serviceId = url.searchParams.get("service_id") ?? undefined;
  const from = url.searchParams.get("from") ?? undefined;
  const to = url.searchParams.get("to") ?? undefined;

  try {
    const dateRange = from && to ? { from, to } : undefined;
    const slots = await getSlots(serviceId, dateRange);
    return NextResponse.json({ ok: true, slots });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch slots";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const slotsInput = Array.isArray(body) ? body : [body];
    const slots = await createSlots(slotsInput);
    return NextResponse.json({ ok: true, slots }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to create slots";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
