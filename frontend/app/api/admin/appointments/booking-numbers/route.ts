import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import {
  getBookingNumbers,
  generateBookingNumbers,
} from "@/lib/appointments/repository";


export async function GET(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const serviceId = url.searchParams.get("service_id") ?? undefined;

  try {
    const numbers = await getBookingNumbers(serviceId);
    return NextResponse.json({ ok: true, numbers });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch booking numbers";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const count = body.count ?? 1;
    const serviceId = body.service_id ?? undefined;
    const numbers = await generateBookingNumbers(count, serviceId);
    return NextResponse.json({ ok: true, numbers }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate booking numbers";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
