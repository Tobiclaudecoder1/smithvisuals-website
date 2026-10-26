import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { revalidatePath } from "next/cache";
import {
  getEventById,
  updateEvent,
  deleteEvent,
  getEventInfoFields,
  setEventInfoFields,
} from "@/lib/events/repository";


export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const event = await getEventById(id);
    if (!event)
      return NextResponse.json({ error: "Event not found" }, { status: 404 });

    const info_fields = await getEventInfoFields(id);
    return NextResponse.json({
      ok: true,
      event: { ...event, info_fields },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch event";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const body = await request.json();
    const { info_fields, ...updates } = body;

    const event = await updateEvent(id, updates);

    let fields = await getEventInfoFields(id);
    if (Array.isArray(info_fields)) {
      fields = await setEventInfoFields(id, info_fields);
    }

    revalidatePath("/events");
    revalidatePath("/api/public/events");
    return NextResponse.json({
      ok: true,
      event: { ...event, info_fields: fields },
    });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to update event";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// PUT is an alias for PATCH (events-manager uses PUT for full updates)
export async function PUT(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return PATCH(request, context);
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    await deleteEvent(id);
    revalidatePath("/events");
    revalidatePath("/api/public/events");
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to delete event";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
