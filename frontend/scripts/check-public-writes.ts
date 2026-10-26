// ---------------------------------------------------------------------------
// Regression check for the ANONYMOUS public write endpoints.
//
//   pnpm check:public-writes
//
// Calls the route handlers directly with real `Request`s, so this is the same
// code POST /api/public/* runs, with a forgeable X-Forwarded-For under our
// control. Needs a running database (docker compose up -d).
//
// The properties asserted, each one a defect an auditor proved live:
//   1. every public write is bounded even when X-Forwarded-For rotates on
//      every request — the old limiter keyed on the client IP ALONE, and
//      10 POSTs with 10 forged IPs were 10x 200
//   2. 20 parallel registrations for a 5-seat event produce 5 `registered`,
//      not 20 (read-then-insert without a transaction)
//   3. an oversized payload is refused instead of stored verbatim
//   4. `services.max_per_slot` is actually enforced (it was never read)
//   5. an invite key / booking number with `assigned_email` set is redeemable
//      ONLY under that address
//   6. the legitimate flows still work
// ---------------------------------------------------------------------------
import assert from "node:assert/strict";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

// Read at import time by lib/security/rate-limit.ts, so it has to be set before
// that module loads. 2 keeps the "rotate the header AND the target" test short;
// the shipped default is 20x the per-IP budget.
process.env.PUBLIC_WRITE_GLOBAL_FACTOR ||= "2";

const TAG = "pwcheck";
const ip = () => `203.0.113.${Math.floor(Math.random() * 254) + 1}`;

function post(url: string, body: unknown, forgedIp = ip()) {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": forgedIp },
    body: JSON.stringify(body),
  });
}

async function main() {
  const { eq, inArray, like, or, sql } = await import("drizzle-orm");
  const { db } = await import("../lib/db/client");
  const { appointmentSlots, bookings, inviteKeys, rateLimits, services } = await import(
    "../lib/db/schema/appointments"
  );
  const { events, eventRegistrations } = await import("../lib/db/schema/events");
  const { newsletterSubscribers, systemSettings } = await import("../lib/db/schema");
  const { reviews } = await import("../lib/db/schema");

  const bookingsRoute = await import("../app/api/public/bookings/route");
  const registerRoute = await import("../app/api/public/events/[slug]/register/route");
  const newsletterRoute = await import("../app/api/public/newsletter/subscribe/route");
  const reviewsRoute = await import("../app/api/public/reviews/route");

  // Some of these endpoints sit behind a module toggle that ships OFF
  // (newsletter). Turn on what this check drives, restore it at the end.
  const { getSetting, setSetting } = await import("../lib/settings/settings-store");
  const savedModules = await getSetting<Record<string, boolean>>("modules");
  await setSetting("modules", {
    ...(savedModules ?? {}),
    termine: true,
    events: true,
    testimonials: true,
    newsletter: true,
  });
  const restoreModules = () =>
    savedModules
      ? setSetting("modules", savedModules)
      : db.delete(systemSettings).where(eq(systemSettings.key, "modules"));

  const clearLimits = () =>
    db
      .delete(rateLimits)
      .where(
        or(
          like(rateLimits.route, "public/%"),
          like(rateLimits.route, "newsletter_subscribe%"),
        ),
      );

  const cleanup = async () => {
    await db.delete(eventRegistrations).where(like(eventRegistrations.email, `%${TAG}%`));
    await db.delete(events).where(like(events.slug, `${TAG}%`));
    await db.delete(bookings).where(like(bookings.email, `%${TAG}%`));
    await db.delete(inviteKeys).where(like(inviteKeys.keyCode, `${TAG}%`));
    await db.delete(appointmentSlots).where(
      inArray(
        appointmentSlots.serviceId,
        db.select({ id: services.id }).from(services).where(like(services.slug, `${TAG}%`)),
      ),
    );
    await db.delete(services).where(like(services.slug, `${TAG}%`));
    await db.delete(newsletterSubscribers).where(like(newsletterSubscribers.email, `%${TAG}%`));
    await db.delete(reviews).where(like(reviews.name, `%${TAG}%`));
    await clearLimits();
  };

  await cleanup();

  // ---- fixtures ----------------------------------------------------------
  const [openService] = await db
    .insert(services)
    .values({
      name: `${TAG} open`,
      slug: `${TAG}-open`,
      authRequirement: "none",
      maxPerSlot: 1,
      isActive: true,
    })
    .returning();

  const [keyService] = await db
    .insert(services)
    .values({
      name: `${TAG} key`,
      slug: `${TAG}-key`,
      authRequirement: "key_only",
      maxPerSlot: 5,
      isActive: true,
    })
    .returning();

  const slot = async (serviceId: number, capacity: number) =>
    (
      await db
        .insert(appointmentSlots)
        .values({
          serviceId,
          slotDate: "2099-01-01",
          startTime: "10:00:00",
          endTime: "11:00:00",
          capacity,
          status: "available",
        })
        .returning()
    )[0];

  const bigSlot = await slot(openService.id, 500);
  const keySlot = await slot(keyService.id, 10);

  await db.insert(inviteKeys).values({
    keyCode: `${TAG}-bound-key`,
    serviceId: keyService.id,
    assignedEmail: `owner-${TAG}@example.com`,
    maxUses: 5,
    isActive: true,
  });

  const [event] = await db
    .insert(events)
    .values({
      name: `${TAG} event`,
      slug: `${TAG}-event`,
      eventDate: "2099-06-01",
      registrationType: "participant",
      maxParticipants: 5,
      registrationOpen: true,
      isActive: true,
    })
    .returning();

  const booking = (email: string, extra: Record<string, unknown> = {}) =>
    bookingsRoute.POST(
      post("http://localhost/api/public/bookings", {
        slotId: String(bigSlot.id),
        serviceId: String(openService.id),
        email,
        name: `${TAG} tester`,
        ...extra,
      }),
    );

  const register = (email: string, extra: Record<string, unknown> = {}) =>
    registerRoute.POST(
      post(`http://localhost/api/public/events/${event.slug}/register`, {
        email,
        name: `${TAG} tester`,
        ...extra,
      }),
      { params: Promise.resolve({ slug: event.slug }) },
    );

  // ---- 1. header rotation is bounded ------------------------------------
  // Every request forges a DIFFERENT client IP, which used to mint a fresh
  // bucket per request. The slot / address / event it targets cannot be
  // rotated, and neither can the global budget.
  await clearLimits();
  const bookingCodes: number[] = [];
  for (let i = 0; i < 12; i++) {
    bookingCodes.push((await booking(`rot${i}-${TAG}@example.com`)).status);
  }
  const bookingsAccepted = bookingCodes.filter((c) => c === 200).length;
  console.log("bookings, 12 POSTs / 12 forged IPs:", bookingCodes.join(" "));
  assert.ok(
    bookingsAccepted <= 5 && bookingCodes.includes(429),
    `header rotation still unbounded on /api/public/bookings (${bookingsAccepted} accepted)`,
  );

  await clearLimits();
  const newsletterCodes: number[] = [];
  for (let i = 0; i < 8; i++) {
    newsletterCodes.push(
      (
        await newsletterRoute.POST(
          post("http://localhost/api/public/newsletter/subscribe", {
            email: `sub-${TAG}@example.com`,
          }) as never,
        )
      ).status,
    );
  }
  console.log("newsletter, 8 POSTs / 8 forged IPs, one address:", newsletterCodes.join(" "));
  assert.ok(newsletterCodes.includes(429), "newsletter still unbounded under header rotation");

  // Rotate the header AND the address: only the global budget is left, which
  // this run set to 3 * PUBLIC_WRITE_GLOBAL_FACTOR(2) = 6.
  await clearLimits();
  const spreadCodes: number[] = [];
  for (let i = 0; i < 10; i++) {
    spreadCodes.push(
      (
        await newsletterRoute.POST(
          post("http://localhost/api/public/newsletter/subscribe", {
            email: `spread${i}-${TAG}@example.com`,
          }) as never,
        )
      ).status,
    );
  }
  console.log("newsletter, 10 POSTs / 10 IPs / 10 addresses:", spreadCodes.join(" "));
  assert.ok(
    spreadCodes.includes(429),
    "rotating BOTH the IP and the target address is still unbounded",
  );

  await clearLimits();
  const reviewCodes: number[] = [];
  for (let i = 0; i < 12; i++) {
    reviewCodes.push(
      (
        await reviewsRoute.POST(
          post("http://localhost/api/public/reviews", {
            name: `${TAG} reviewer`,
            content: "Sehr gut.",
            rating: 5,
            target_type: "service",
            target_id: String(openService.id),
          }),
        )
      ).status,
    );
  }
  console.log("reviews, 12 POSTs / 12 forged IPs:", reviewCodes.join(" "));
  assert.ok(reviewCodes.includes(429), "reviews still unbounded under header rotation");

  await clearLimits();
  const registerCodes: number[] = [];
  for (let i = 0; i < 12; i++) {
    registerCodes.push((await register(`seq${i}-${TAG}@example.com`)).status);
  }
  console.log("event register, 12 POSTs / 12 forged IPs:", registerCodes.join(" "));
  assert.ok(registerCodes.includes(429), "event registration still unbounded");

  // ---- 2. event capacity is race-free -----------------------------------
  await db.delete(eventRegistrations).where(eq(eventRegistrations.eventId, event.id));
  await clearLimits();
  const burst = await Promise.all(
    Array.from({ length: 20 }, (_, i) => register(`par${i}-${TAG}@example.com`)),
  );
  const [{ registered }] = await db
    .select({ registered: sql<number>`count(*) filter (where status = 'registered')::int` })
    .from(eventRegistrations)
    .where(eq(eventRegistrations.eventId, event.id));
  console.log(
    "20 parallel registrations, max_participants=5 ->",
    burst.map((r) => r.status).join(" "),
    `| registered=${registered}`,
  );
  assert.equal(registered, 5, `event capacity overshot: ${registered} registered, expected 5`);

  // ---- 3. oversized payload is refused ----------------------------------
  await clearLimits();
  const huge = await register(`huge-${TAG}@example.com`, {
    name: "x".repeat(200_000),
    notes: "y".repeat(200_000),
    form_data: { blob: "z".repeat(500_000) },
  });
  console.log("900 KB registration payload ->", huge.status);
  assert.equal(huge.status, 413, "oversized payload was accepted");

  const [{ count: stored }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(eventRegistrations)
    .where(like(eventRegistrations.email, `huge-${TAG}%`));
  assert.equal(stored, 0, "oversized payload reached the database");

  // ---- 4. max_per_slot is enforced --------------------------------------
  await clearLimits();
  const first = await booking(`repeat-${TAG}@example.com`);
  const second = await booking(`repeat-${TAG}@example.com`);
  console.log(
    "max_per_slot=1, same address twice ->",
    first.status,
    second.status,
    "|",
    ((await second.json()) as { error?: string }).error,
  );
  assert.equal(first.status, 200, "the first booking should succeed");
  assert.equal(second.status, 409, "max_per_slot was not enforced");

  // ---- 5. assigned_email binds the code ---------------------------------
  await clearLimits();
  const keyBooking = (email: string) =>
    bookingsRoute.POST(
      post("http://localhost/api/public/bookings", {
        slotId: String(keySlot.id),
        serviceId: String(keyService.id),
        email,
        name: `${TAG} tester`,
        inviteKey: `${TAG}-bound-key`,
      }),
    );

  const wrongHolder = await keyBooking(`thief-${TAG}@example.com`);
  console.log("bound invite key, wrong address ->", wrongHolder.status);
  assert.equal(wrongHolder.status, 403, "a bound invite key was redeemed under another address");

  const rightHolder = await keyBooking(`owner-${TAG}@example.com`);
  console.log("bound invite key, assigned address ->", rightHolder.status);
  assert.equal(rightHolder.status, 200, "the assigned holder can no longer redeem their key");

  // ---- 6. the legitimate flows still work --------------------------------
  await clearLimits();
  const okBooking = await booking(`legit-${TAG}@example.com`);
  assert.equal(okBooking.status, 200, "a plain booking broke");
  assert.ok(((await okBooking.json()) as { bookingId?: string }).bookingId, "no bookingId returned");

  const okReview = await reviewsRoute.POST(
    post("http://localhost/api/public/reviews", {
      name: `${TAG} reviewer`,
      email: `legit-${TAG}@example.com`,
      content: "Alles bestens.",
      rating: 5,
    }),
  );
  assert.equal(okReview.status, 201, "a plain review broke");

  const okNewsletter = await newsletterRoute.POST(
    post("http://localhost/api/public/newsletter/subscribe", {
      email: `legit-${TAG}@example.com`,
      name: "Legit",
    }) as never,
  );
  assert.equal(okNewsletter.status, 200, "a plain newsletter signup broke");

  const badEmail = await newsletterRoute.POST(
    post("http://localhost/api/public/newsletter/subscribe", { email: "not-an-email" }) as never,
  );
  assert.equal(badEmail.status, 400, "an address without @ was accepted");

  console.log("legit booking / review / newsletter: 200 201 200, malformed address: 400");

  await cleanup();
  await restoreModules();
  console.log("\ncheck:public-writes OK");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
