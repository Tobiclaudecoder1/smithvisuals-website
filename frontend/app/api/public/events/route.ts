import { NextResponse } from "next/server";
import { getModuleConfig } from "@/lib/modules/module-store";
import { getActiveEvents, getRegistrationCounts } from "@/lib/events/repository";

export async function GET() {
  const config = await getModuleConfig();
  if (!config.events) {
    return NextResponse.json(
      { error: "Events module disabled" },
      { status: 404 },
    );
  }

  try {
    const events = await getActiveEvents();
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
    return NextResponse.json({ ok: true, data: eventsWithCounts });
  } catch (err: unknown) {
    // Log the detail, return a fixed string — the message can carry SQL
    // text, column names and payload fragments.
    console.error("[public/events] fetch failed:", err);
    return NextResponse.json({ error: "Failed to fetch events" }, { status: 500 });
  }
}
