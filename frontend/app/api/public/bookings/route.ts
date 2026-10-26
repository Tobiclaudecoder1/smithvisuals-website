import { and, eq, gt, isNull, lt, ne, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  appointmentSlots,
  bookingNumbers,
  bookings,
  inviteKeys,
  services,
} from "@/lib/db/schema/appointments";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import * as input from "@/lib/security/input";
import { NextResponse } from "next/server";

type BookingRequestBody = {
  slotId?: unknown;
  serviceId?: unknown;
  email?: unknown;
  name?: unknown;
  bookingNumber?: unknown;
  inviteKey?: unknown;
};

/** Thrown inside the transaction to roll back with a specific client message. */
class BookingConflict extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/**
 * A code (invite key / booking number) may be bound to one address via
 * `assigned_email`. The admin UI presents it as belonging to that person, so
 * redemption has to honour it — otherwise whoever gets hold of the code books
 * under any address they like. `null` stays unbound (a generic code).
 */
const boundTo = (
  column: typeof inviteKeys.assignedEmail | typeof bookingNumbers.assignedEmail,
  emailLower: string,
) =>
  or(isNull(column), sql`lower(${column}) = ${emailLower}`);

export async function POST(request: Request) {
  const moduleConfig = await getModuleConfig();
  if (!moduleConfig.termine) {
    return NextResponse.json({ error: "Termine module is disabled" }, { status: 404 });
  }

  const parsed = await input.readJsonBody<BookingRequestBody>(request);
  if (!parsed.ok) return parsed.response;
  const payload = parsed.body ?? {};

  let email: string;
  let name: string;
  let bookingNumber: string | null;
  let inviteKey: string | null;
  try {
    email = input.email(payload.email);
    name = input.text(payload.name, "name", { max: 120, required: true })!;
    bookingNumber = input.text(payload.bookingNumber, "bookingNumber", { max: 128 });
    inviteKey = input.text(payload.inviteKey, "inviteKey", { max: 128 });
  } catch (error) {
    const response = input.invalidInputResponse(error);
    if (response) return response;
    throw error;
  }

  const slotIdNum = Number(payload.slotId);
  const serviceIdNum = Number(payload.serviceId);
  if (!Number.isInteger(slotIdNum) || !Number.isInteger(serviceIdNum)) {
    return NextResponse.json(
      { error: "Fields slotId and serviceId must be numeric ids." },
      { status: 400 },
    );
  }

  // The slot is the scarce thing here, and unlike the caller's IP it cannot be
  // rotated: filling up a calendar means hitting the same slots over and over.
  const limited = await rateLimitGuard({
    route: "public/bookings",
    maxAttempts: 5,
    windowSeconds: 600,
    blockDurationSeconds: 1800,
    headers: request.headers,
    subject: `slot:${slotIdNum}`,
  });
  if (limited) return limited;

  // 1. Load the service
  const [service] = await db
    .select({
      id: services.id,
      authRequirement: services.authRequirement,
      bookingNumberRequired: services.bookingNumberRequired,
      maxPerSlot: services.maxPerSlot,
    })
    .from(services)
    .where(and(eq(services.id, serviceIdNum), eq(services.isActive, true)))
    .limit(1);

  if (!service) {
    return NextResponse.json({ error: "Service not found." }, { status: 404 });
  }

  // 2. Auth requirement — `none` needs nothing beyond the validated fields
  // above. There is no `email_only` mode: it never did anything the `none`
  // path does not already do (see lib/appointments/types.ts).
  const user =
    service.authRequirement === "registered_users" ? await getCurrentUser() : null;
  if (service.authRequirement === "registered_users" && !user) {
    return NextResponse.json(
      { error: "Für diesen Service ist eine Anmeldung erforderlich." },
      { status: 401 },
    );
  }

  if (service.authRequirement === "key_only") {
    if (!inviteKey) {
      return NextResponse.json(
        { error: "Ein Einladungsschlüssel ist erforderlich." },
        { status: 400 },
      );
    }

    // Read first purely for the specific error message; the claim below is the
    // authoritative, race-free check.
    const [keyData] = await db
      .select({
        isActive: inviteKeys.isActive,
        expiresAt: inviteKeys.expiresAt,
        useCount: inviteKeys.useCount,
        maxUses: inviteKeys.maxUses,
        assignedEmail: inviteKeys.assignedEmail,
      })
      .from(inviteKeys)
      .where(and(eq(inviteKeys.keyCode, inviteKey), eq(inviteKeys.serviceId, serviceIdNum)))
      .limit(1);

    if (!keyData) {
      return NextResponse.json({ error: "Ungültiger Einladungsschlüssel." }, { status: 400 });
    }
    if (!keyData.isActive) {
      return NextResponse.json(
        { error: "Dieser Einladungsschlüssel ist nicht mehr aktiv." },
        { status: 400 },
      );
    }
    if (keyData.expiresAt && keyData.expiresAt < new Date()) {
      return NextResponse.json(
        { error: "Dieser Einladungsschlüssel ist abgelaufen." },
        { status: 400 },
      );
    }
    if (keyData.useCount >= keyData.maxUses) {
      return NextResponse.json(
        { error: "Dieser Einladungsschlüssel wurde bereits vollständig genutzt." },
        { status: 400 },
      );
    }
    if (keyData.assignedEmail && keyData.assignedEmail.trim().toLowerCase() !== email) {
      return NextResponse.json(
        { error: "Dieser Einladungsschlüssel ist an eine andere E-Mail-Adresse vergeben." },
        { status: 403 },
      );
    }
  }

  if (service.bookingNumberRequired) {
    if (!bookingNumber) {
      return NextResponse.json(
        { error: "Eine Buchungsnummer ist erforderlich." },
        { status: 400 },
      );
    }

    const [bnData] = await db
      .select({
        isUsed: bookingNumbers.isUsed,
        assignedEmail: bookingNumbers.assignedEmail,
      })
      .from(bookingNumbers)
      .where(
        and(eq(bookingNumbers.code, bookingNumber), eq(bookingNumbers.serviceId, serviceIdNum)),
      )
      .limit(1);

    if (!bnData) {
      return NextResponse.json({ error: "Ungültige Buchungsnummer." }, { status: 400 });
    }
    if (bnData.isUsed) {
      return NextResponse.json(
        { error: "Diese Buchungsnummer wurde bereits verwendet." },
        { status: 400 },
      );
    }
    if (bnData.assignedEmail && bnData.assignedEmail.trim().toLowerCase() !== email) {
      return NextResponse.json(
        { error: "Diese Buchungsnummer ist an eine andere E-Mail-Adresse vergeben." },
        { status: 403 },
      );
    }
  }

  // 3. Claim capacity, key and booking number in one transaction. Every mutation
  // re-checks its own precondition in the WHERE clause, so two concurrent
  // requests for the last seat cannot both succeed.
  try {
    const bookingId = await db.transaction(async (tx) => {
      const [slot] = await tx
        .update(appointmentSlots)
        .set({
          bookedCount: sql`${appointmentSlots.bookedCount} + 1`,
          status: sql`case when ${appointmentSlots.bookedCount} + 1 >= ${appointmentSlots.capacity} then 'full' else ${appointmentSlots.status} end`,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(appointmentSlots.id, slotIdNum),
            eq(appointmentSlots.serviceId, serviceIdNum),
            eq(appointmentSlots.status, "available"),
            lt(appointmentSlots.bookedCount, appointmentSlots.capacity),
          ),
        )
        .returning({ id: appointmentSlots.id });

      if (!slot) {
        throw new BookingConflict(
          "Dieses Zeitfenster ist leider nicht mehr verfügbar.",
          409,
        );
      }

      // `services.max_per_slot` is the PER-ACTOR cap (`slot.capacity` is the
      // total): one address must not take the whole slot. Safe to read after
      // the UPDATE above — that took the slot's row lock, so every concurrent
      // booking for this slot is serialised behind it.
      const [mine] = await tx
        .select({ count: sql<number>`count(*)::int` })
        .from(bookings)
        .where(
          and(
            eq(bookings.slotId, slotIdNum),
            sql`lower(${bookings.email}) = ${email}`,
            ne(bookings.status, "cancelled"),
          ),
        );
      if ((mine?.count ?? 0) >= service.maxPerSlot) {
        throw new BookingConflict(
          `Für dieses Zeitfenster sind maximal ${service.maxPerSlot} Buchung${service.maxPerSlot !== 1 ? "en" : ""} pro E-Mail-Adresse möglich.`,
          409,
        );
      }

      if (service.authRequirement === "key_only" && inviteKey) {
        const [claimed] = await tx
          .update(inviteKeys)
          .set({ useCount: sql`${inviteKeys.useCount} + 1` })
          .where(
            and(
              eq(inviteKeys.keyCode, inviteKey),
              eq(inviteKeys.serviceId, serviceIdNum),
              eq(inviteKeys.isActive, true),
              lt(inviteKeys.useCount, inviteKeys.maxUses),
              or(isNull(inviteKeys.expiresAt), gt(inviteKeys.expiresAt, new Date())),
              boundTo(inviteKeys.assignedEmail, email),
            ),
          )
          .returning({ id: inviteKeys.id });
        if (!claimed) {
          throw new BookingConflict("Ungültiger Einladungsschlüssel.", 400);
        }
      }

      if (service.bookingNumberRequired && bookingNumber) {
        const [claimed] = await tx
          .update(bookingNumbers)
          .set({ isUsed: true, usedAt: new Date() })
          .where(
            and(
              eq(bookingNumbers.code, bookingNumber),
              eq(bookingNumbers.serviceId, serviceIdNum),
              eq(bookingNumbers.isUsed, false),
              boundTo(bookingNumbers.assignedEmail, email),
            ),
          )
          .returning({ id: bookingNumbers.id });
        if (!claimed) {
          throw new BookingConflict("Diese Buchungsnummer wurde bereits verwendet.", 400);
        }
      }

      const [booking] = await tx
        .insert(bookings)
        .values({
          slotId: slotIdNum,
          serviceId: serviceIdNum,
          userId: user?.id ?? null,
          email,
          name,
          bookingNumber: bookingNumber ?? null,
          inviteKey: inviteKey ?? null,
        })
        .returning({ id: bookings.id });

      return String(booking.id);
    });

    return NextResponse.json({ ok: true, bookingId });
  } catch (error) {
    if (error instanceof BookingConflict) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[public/bookings] booking failed", error);
    return NextResponse.json(
      { error: "Buchung konnte nicht erstellt werden." },
      { status: 500 },
    );
  }
}
