import { NextResponse } from "next/server";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  getEventBySlug,
  getEventInfoFields,
  getRegistrationCounts,
} from "@/lib/events/repository";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const config = await getModuleConfig();
  if (!config.events) {
    return NextResponse.json(
      { error: "Events module disabled" },
      { status: 404 },
    );
  }

  try {
    const { slug } = await params;
    const event = await getEventBySlug(slug);
    if (!event || !event.is_active) {
      return NextResponse.json(
        { error: "Event not found" },
        { status: 404 },
      );
    }

    const [info_fields, counts] = await Promise.all([
      getEventInfoFields(event.id),
      getRegistrationCounts(event.id),
    ]);

    return NextResponse.json({
      ok: true,
      data: {
        ...event,
        info_fields,
        participants_count: counts.participants,
        spectators_count: counts.spectators,
      },
    });
  } catch (err: unknown) {
    // Log the detail, return a fixed string — the message can carry SQL
    // text, column names and payload fragments.
    console.error("[public/events/:slug] fetch failed:", err);
    return NextResponse.json({ error: "Failed to fetch event" }, { status: 500 });
  }
}
