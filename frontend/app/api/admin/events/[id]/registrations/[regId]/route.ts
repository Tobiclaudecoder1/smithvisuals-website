import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import {
  updateEventRegistration,
  deleteEventRegistration,
  getEventById,
  getEventRegistrationById,
  getEventRegistrations,
} from "@/lib/events/repository";
import {
  sendRegistrationConfirmationEmail,
  sendRegistrationCancelledEmail,
  sendWaitlistPromotedEmail,
} from "@/lib/events/email";


/**
 * Auto-promote the oldest waitlist registration (same role) to "registered"
 * when a cancellation frees up a spot. Best-effort — errors are swallowed.
 */
async function promoteFromWaitlist(eventId: string, role: string): Promise<void> {
  try {
    // getEventRegistrations returns rows ordered by created_at DESC, so the last
    // element is the oldest (earliest) waitlist entry.
    const waitlisted = await getEventRegistrations(eventId, { role, status: "waitlist" });
    if (waitlisted.length === 0) return;

    const first = waitlisted[waitlisted.length - 1]; // oldest entry
    const promoted = await updateEventRegistration(first.id, { status: "registered" });

    // Send promotion email — also best-effort.
    try {
      const event = await getEventById(eventId);
      if (event) {
        await sendWaitlistPromotedEmail({
          to: promoted.email,
          name: promoted.name,
          eventName: event.name,
          eventDate: event.event_date,
          eventLocation: event.location,
        });
      }
    } catch (emailErr) {
      console.error("[Events] Failed to send waitlist promotion email:", emailErr);
    }
  } catch (err) {
    console.error("[Events] Failed to promote from waitlist:", err);
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; regId: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id: eventId, regId } = await params;
    const body = await request.json();

    // Fetch the current registration state before updating so we can detect
    // status transitions and send the appropriate email.
    const previousRegistration = await getEventRegistrationById(regId);
    const previousStatus = previousRegistration?.status ?? null;

    const registration = await updateEventRegistration(regId, body);

    const newStatus = registration.status;
    const statusChanged = previousStatus !== null && previousStatus !== newStatus;

    // Send email notifications for status transitions — never crash the route.
    if (statusChanged && (newStatus === "confirmed" || newStatus === "cancelled")) {
      try {
        const event = await getEventById(eventId);
        if (event) {
          if (newStatus === "confirmed") {
            await sendRegistrationConfirmationEmail({
              to: registration.email,
              name: registration.name,
              eventName: event.name,
              eventDate: event.event_date,
              eventLocation: event.location,
              role: registration.role,
            });
          } else if (newStatus === "cancelled") {
            await sendRegistrationCancelledEmail({
              to: registration.email,
              name: registration.name,
              eventName: event.name,
            });
          }
        }
      } catch (emailErr) {
        // Email delivery failure must not block the API response.
        console.error("[Events] Failed to send status-change email:", emailErr);
      }
    }

    // Auto-promote oldest waitlist registration when a slot opens up.
    if (statusChanged && newStatus === "cancelled") {
      // Fire-and-forget — promoteFromWaitlist swallows its own errors.
      promoteFromWaitlist(eventId, registration.role).catch((err: unknown) => {
        console.error("[Events] Waitlist promotion rejected:", err);
      });
    }

    return NextResponse.json({ ok: true, registration });
  } catch (err: unknown) {
    console.error("[Events] Failed to update registration:", err);
    const message =
      err instanceof Error ? err.message : "Failed to update registration";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; regId: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { regId } = await params;
    await deleteEventRegistration(regId);
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    console.error("[Events] Failed to delete registration:", err);
    const message =
      err instanceof Error ? err.message : "Failed to delete registration";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
