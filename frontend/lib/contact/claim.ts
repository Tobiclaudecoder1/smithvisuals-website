import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Capability token that lets a guest attach a ticket they filed to an account.
 *
 * WHY THIS EXISTS
 * ---------------
 * A guest ticket carries only `customer_email`. Matching that against a session
 * email is NOT proof of ownership — anyone can register victim@example.com —
 * so `ticketClaimEmail()` demands `emailVerified`. But the template ships
 * `ENABLE_SMTP=false` + `requireEmailVerification:false`, so nobody can ever
 * become verified out of the box and the guest ticket is unreachable forever.
 *
 * The fix is to stop asking "do you claim this address?" and ask "were you the
 * one who filed it?". The submit endpoint hands the submitter a token; showing
 * it back proves possession of something only that submitter received. The
 * claim endpoint then writes `contact_requests.user_id`, after which ownership
 * runs through the plain `user_id` path and no email matching is involved at
 * all. Nothing here widens the email path — that still requires verification.
 *
 * Stateless on purpose: an HMAC over the request id needs no column, no
 * migration and no row to expire. `request_id` itself is NOT usable as the
 * capability — it is 12 hex chars of md5(random()||clock_timestamp()), i.e. a
 * short, non-cryptographic identifier that is printed in admin UIs and email
 * subjects.
 *
 * Token never expires and is not single-use, same as the "here is
 * your ticket link" mails every helpdesk sends. If that ever matters, add an
 * issued-at to the signed payload and reject old ones — no schema change
 * needed for that either.
 */
const CLAIM_PREFIX = "contact-claim:v1:";

/** Signature for `requestId`, or null when no secret is configured. */
export function signTicketClaim(requestId: string): string | null {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) {
    // Degrade closed, loudly: without a secret nothing can be signed, so no
    // claim link is offered and verifyTicketClaim() rejects everything.
    console.error(
      "[contact] BETTER_AUTH_SECRET is unset — cannot issue ticket claim links.",
    );
    return null;
  }
  return createHmac("sha256", secret)
    .update(CLAIM_PREFIX + requestId)
    .digest("base64url");
}

export function verifyTicketClaim(
  requestId: string,
  token: string | null | undefined,
): boolean {
  if (!token) return false;
  const expected = signTicketClaim(requestId);
  if (!expected) return false;

  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(token, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
