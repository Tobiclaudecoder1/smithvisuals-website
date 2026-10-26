import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  getEventBySlug,
  getRegistrationCounts,
  getEventRegistrationFormFields,
  createEventRegistration,
  countRegistrationsByFieldOption,
  lockEventForRegistration,
} from "@/lib/events/repository";
import {
  sendNewRegistrationNotifyAdmin,
  getAdminNotificationEmail,
} from "@/lib/events/email";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import * as input from "@/lib/security/input";

const EVENT_REGISTER_ROUTE = "public/events/register";

type RegisterBody = {
  email?: unknown;
  name?: unknown;
  role?: unknown;
  notes?: unknown;
  form_data?: unknown;
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;

  // The event is the scarce resource: its seats are finite and, unlike the
  // caller's X-Forwarded-For, the slug cannot be rotated by someone who wants
  // to exhaust THIS event. 5 registrations / hour per IP, per event, and a
  // global budget on top — see rateLimitGuard.
  const limited = await rateLimitGuard({
    route: EVENT_REGISTER_ROUTE,
    maxAttempts: 5,
    windowSeconds: 3600,
    blockDurationSeconds: 7200,
    headers: request.headers,
    subject: `event:${slug.slice(0, 200)}`,
    message: "Zu viele Anmeldungen",
  });
  if (limited) return limited;

  const config = await getModuleConfig();
  if (!config.events) {
    return NextResponse.json({ error: "Events module disabled" }, { status: 404 });
  }

  const parsed = await input.readJsonBody<RegisterBody>(request);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body ?? {};

  try {
    const event = await getEventBySlug(slug);
    if (!event || !event.is_active) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    // Check registration is open
    if (!event.registration_open) {
      return NextResponse.json({ error: "Registration is closed" }, { status: 400 });
    }

    // Check registration deadline
    if (event.registration_deadline) {
      const deadline = new Date(event.registration_deadline);
      if (new Date() > deadline) {
        return NextResponse.json(
          { error: "Registration deadline has passed" },
          { status: 400 },
        );
      }
    }

    // Everything below this line is anonymous input landing in unbounded
    // text/jsonb columns — validate and cap it before it reaches the DB.
    let email: string;
    let name: string;
    let notes: string | null;
    let formData: Record<string, unknown> | null;
    try {
      email = input.email(body.email);
      name = input.text(body.name, "name", { max: 120, required: true })!;
      notes = input.text(body.notes, "notes", { max: 2000 });
      formData = input.jsonObject(body.form_data, "form_data");
    } catch (error) {
      const response = input.invalidInputResponse(error);
      if (response) return response;
      throw error;
    }

    // Validate required custom form fields
    const customFields = await getEventRegistrationFormFields(event.id);
    const missingFields: string[] = [];
    for (const field of customFields) {
      if (field.required) {
        const val = formData?.[field.label];
        if (val === undefined || val === null || val === "" || val === "false") {
          missingFields.push(field.label);
        }
      }
    }
    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Pflichtfelder fehlen: ${missingFields.join(", ")}` },
        { status: 400 },
      );
    }

    // Validate role against event registration type
    const role = body.role === "spectator" ? "spectator" : "participant";
    if (event.registration_type === "participant" && role === "spectator") {
      return NextResponse.json(
        { error: "This event only accepts participants" },
        { status: 400 },
      );
    }
    if (event.registration_type === "spectator" && role === "participant") {
      return NextResponse.json(
        { error: "This event only accepts spectators" },
        { status: 400 },
      );
    }

    // Determine payment status
    const paymentStatus = event.requires_payment ? "pending" : "free";

    // Capacity + insert in ONE transaction, behind the event's row lock.
    // Read-then-insert without it let 20 parallel requests all pass a
    // `max_participants = 5` check and all land as `status='registered'`.
    const registration = await db.transaction(async (tx) => {
      await lockEventForRegistration(tx, event.id);

      let status: "registered" | "waitlist" = "registered";
      const counts = await getRegistrationCounts(event.id, tx);
      if (
        role === "participant" &&
        event.max_participants !== null &&
        counts.participants >= event.max_participants
      ) {
        status = "waitlist";
      }
      if (
        role === "spectator" &&
        event.max_spectators !== null &&
        counts.spectators >= event.max_spectators
      ) {
        status = "waitlist";
      }

      // Per-option capacities for select fields
      if (status !== "waitlist" && formData) {
        for (const field of customFields) {
          if (
            field.field_type === "select" &&
            field.option_capacities &&
            Object.keys(field.option_capacities).length > 0
          ) {
            const chosenOption = formData[field.label];
            if (
              typeof chosenOption === "string" &&
              chosenOption &&
              field.option_capacities[chosenOption] !== undefined
            ) {
              const limit = field.option_capacities[chosenOption];
              const currentCount = await countRegistrationsByFieldOption(
                event.id,
                field.label,
                chosenOption,
                tx,
              );
              if (currentCount >= limit) {
                status = "waitlist";
                break;
              }
            }
          }
        }
      }

      return createEventRegistration(
        {
          event_id: event.id,
          user_id: null,
          email,
          name,
          role,
          status,
          payment_status: paymentStatus,
          payment_ref: null,
          payment_amount_cents: event.requires_payment ? event.price_cents : null,
          notes,
          form_data: formData,
        },
        tx,
      );
    });

    // Notify admin about the new registration — never block the response.
    try {
      const adminEmail = await getAdminNotificationEmail();
      if (adminEmail) {
        await sendNewRegistrationNotifyAdmin({
          adminEmail,
          registrantName: registration.name,
          registrantEmail: registration.email,
          eventName: event.name,
          eventDate: event.event_date,
          role: registration.role,
          // Row ids are declared `string` but come back from Postgres as
          // numbers (serial columns) — coerce here, don't rely on the type.
          registrationId: String(registration.id),
        });
      }
    } catch (emailErr) {
      console.error("[Events] Failed to send admin notification email:", emailErr);
    }

    return NextResponse.json(
      { ok: true, data: registration, status: registration.status },
      { status: 201 },
    );
  } catch (err: unknown) {
    // Log the detail, return a fixed string: the message can carry SQL text,
    // column names and payload fragments.
    console.error("[public/events/register] registration failed:", err);
    return NextResponse.json({ error: "Failed to register for event" }, { status: 500 });
  }
}
