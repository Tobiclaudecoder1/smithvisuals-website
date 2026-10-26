// ---------------------------------------------------------------------------
// Regression check for the contact ticket ownership filter.
//
//   npm run check:contact-ownership
//
// The legacy DB protected contact_requests with the RLS policy
// `contact_requests_owner_read` (user_id = auth.uid()); plain Postgres has no
// RLS, so listContactRequests({ ownedBy }) reimplements it. This asserts the
// reimplementation still holds — in particular that an UNVERIFIED session email
// cannot claim a guest ticket that merely carries that address.
// ---------------------------------------------------------------------------
import assert from "node:assert/strict";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

async function main() {
  // Imported after loadProjectEnv(): lib/db/client.ts opens the pool on import.
  const { eq } = await import("drizzle-orm");
  const { db } = await import("../lib/db/client");
  const { contactRequests } = await import("../lib/db/schema");
  const { user: authUser } = await import("../lib/db/schema/auth");
  const { listContactRequests } = await import("../lib/contact/repository");
  const { ticketClaimEmail } = await import("../lib/contact/utils");

  const victimEmail = "ownership-check-victim@example.com";

  // Real rows: contact_requests.user_id is a FK to auth_user.
  const [claimant, otherAccount] = await db
    .insert(authUser)
    .values([
      { name: "ownership check claimant", email: victimEmail, emailVerified: false },
      {
        name: "ownership check other",
        email: "ownership-check-other@example.com",
        emailVerified: false,
      },
    ])
    .returning({ id: authUser.id });
  const strangerUserId = claimant.id;

  const [guest] = await db
    .insert(contactRequests)
    .values({
      formKey: "general",
      customerEmail: victimEmail,
      subject: "ownership check guest ticket",
      payload: {},
    })
    .returning({ id: contactRequests.id, requestId: contactRequests.requestId });

  try {
    const verified = ticketClaimEmail({ email: victimEmail, emailVerified: true });
    const unverified = ticketClaimEmail({ email: victimEmail, emailVerified: false });
    assert.equal(verified, victimEmail);
    assert.equal(unverified, null);

    const asAttacker = await listContactRequests({
      limit: 50,
      ownedBy: { userId: strangerUserId, email: unverified },
    });
    assert.ok(
      !asAttacker.some((t) => t.request_id === guest.requestId),
      "unverified session email must NOT claim a guest ticket",
    );

    const asOwner = await listContactRequests({
      limit: 50,
      ownedBy: { userId: strangerUserId, email: verified },
    });
    assert.ok(
      asOwner.some((t) => t.request_id === guest.requestId),
      "verified session email must claim its guest ticket",
    );

    const asAdmin = await listContactRequests({ limit: 50 });
    assert.ok(
      asAdmin.some((t) => t.request_id === guest.requestId),
      "admin listing (no ownedBy) must be unfiltered",
    );

    // --- claim-by-capability (the path that replaces email verification) ---
    const { signTicketClaim, verifyTicketClaim } = await import("../lib/contact/claim");
    const { claimContactRequestForUser } = await import("../lib/contact/repository");

    const token = signTicketClaim(guest.requestId);
    assert.ok(token, "a claim token must be issuable (BETTER_AUTH_SECRET set?)");
    assert.equal(verifyTicketClaim(guest.requestId, token), true);
    // Forged / swapped / absent tokens must all fail.
    assert.equal(verifyTicketClaim(guest.requestId, "not-the-token"), false);
    assert.equal(verifyTicketClaim(guest.requestId, null), false);
    assert.equal(
      verifyTicketClaim("some-other-ticket", token),
      false,
      "a token must not be replayable against a different ticket",
    );

    // Right token, wrong address → no claim.
    assert.equal(
      await claimContactRequestForUser(guest.requestId, strangerUserId, "someone-else@example.com"),
      false,
      "a claim must not succeed for a different email address",
    );

    // Right token, right address → owned by user_id from now on.
    assert.equal(
      await claimContactRequestForUser(guest.requestId, strangerUserId, victimEmail),
      true,
    );
    const afterClaim = await listContactRequests({
      limit: 50,
      ownedBy: { userId: strangerUserId, email: null }, // unverified: no email path
    });
    assert.ok(
      afterClaim.some((t) => t.request_id === guest.requestId),
      "a claimed ticket must be visible via user_id alone, without email verification",
    );

    // Re-opening the link is idempotent, but a *second* account cannot take it.
    assert.equal(
      await claimContactRequestForUser(guest.requestId, strangerUserId, victimEmail),
      true,
    );
    assert.equal(
      await claimContactRequestForUser(guest.requestId, otherAccount.id, victimEmail),
      false,
      "an already-claimed ticket must not be re-claimed by another account",
    );

    console.log("ok: contact ticket ownership filter + claim capability hold");
  } finally {
    await db.delete(contactRequests).where(eq(contactRequests.id, guest.id));
    await db.delete(authUser).where(eq(authUser.id, claimant.id));
    await db.delete(authUser).where(eq(authUser.id, otherAccount.id));
    process.exit(0);
  }
}

main();
