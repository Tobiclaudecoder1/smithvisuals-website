import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { revalidatePath } from "next/cache";
import {
  getEvents,
  createEvent,
  setEventInfoFields,
  getRegistrationCounts,
} from "@/lib/events/repository";


export async function GET() {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const events = await getEvents();
    const eventsWithCounts = await Promise.all(
      events.map(async (event) => {
        const counts = await getRegistrationCounts(event.id);
        return {
          ...event,
          participants_count: counts.participants,
          spectators_count: counts.spectators,
        };
      }),
    );
    return NextResponse.json({ ok: true, events: eventsWithCounts });
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch events";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { info_fields, ...eventData } = body;

    const event = await createEvent(eventData);

    let fields: Awaited<ReturnType<typeof setEventInfoFields>> = [];
    if (Array.isArray(info_fields) && info_fields.length > 0) {
      fields = await setEventInfoFields(event.id, info_fields);
    }

    revalidatePath("/events");
    revalidatePath("/api/public/events");
    return NextResponse.json(
      { ok: true, event: { ...event, info_fields: fields } },
      { status: 201 },
    );
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Failed to create event";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
