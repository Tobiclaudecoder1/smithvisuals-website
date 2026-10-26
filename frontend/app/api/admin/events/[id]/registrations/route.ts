import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import {
  getEventRegistrations,
  createEventRegistration,
} from "@/lib/events/repository";


export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const { searchParams } = new URL(request.url);
    const role = searchParams.get("role") ?? undefined;
    const status = searchParams.get("status") ?? undefined;

    const registrations = await getEventRegistrations(id, { role, status });
    return NextResponse.json({ ok: true, registrations });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch registrations";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();

    const registration = await createEventRegistration({
      ...body,
      event_id: id,
    });
    return NextResponse.json(
      { ok: true, registration },
      { status: 201 },
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to create registration";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
