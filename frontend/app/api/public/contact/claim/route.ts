import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { verifyTicketClaim } from "@/lib/contact/claim";
import { claimContactRequestForUser } from "@/lib/contact/repository";
import { revalidateContactRoutes } from "@/lib/contact/cache";
import { rateLimitGuard } from "@/lib/security/rate-limit";

/**
 * Attach a guest-submitted ticket to the signed-in account.
 *
 * Two independent facts must hold, and neither alone is enough:
 *   1. possession of the claim token issued to the submitter (unforgeable HMAC)
 *   2. the session email equals the address the ticket was filed under
 *
 * (1) is what replaces email verification: it proves you are the person who
 * filed the ticket, which `emailVerified` never could. (2) keeps a link that
 * leaked (screenshot, shared inbox, browser history) from being adopted by a
 * bystander. Registering someone's address without the token gets you nothing,
 * which is the cross-user hole this whole area exists to keep closed.
 *
 * GET-with-side-effect is deliberate — this is a link people click from a
 * success screen or a confirmation mail. The CSRF exposure is bounded to
 * "a victim adopts a ticket addressed to the victim's own email", i.e. the
 * intended outcome of the flow, so a confirmation step would buy nothing.
 */
export async function GET(request: Request) {
  const limited = await rateLimitGuard({
    route: "public/contact/claim",
    maxAttempts: 20,
    windowSeconds: 600,
    blockDurationSeconds: 1800,
  });
  if (limited) return limited;

  const url = new URL(request.url);
  const requestId = (url.searchParams.get("id") ?? "").trim().toLowerCase();
  const token = url.searchParams.get("t");

  const back = (result: string) =>
    NextResponse.redirect(new URL(`/my-profile?claim=${result}`, request.url));

  const user = await getCurrentUser();
  if (!user) {
    // Keep the token in the return path so the claim survives the detour.
    const next = encodeURIComponent(`/api/public/contact/claim${url.search}`);
    return NextResponse.redirect(new URL(`/auth/login?next=${next}`, request.url));
  }

  if (!requestId || !verifyTicketClaim(requestId, token)) {
    console.error(`[contact] rejected ticket claim for "${requestId}": bad token`);
    return back("denied");
  }

  const email = typeof user.email === "string" ? user.email.trim().toLowerCase() : "";
  if (!email) return back("denied");

  const ok = await claimContactRequestForUser(requestId, user.id, email);
  if (!ok) {
    console.error(
      `[contact] ticket claim for "${requestId}" denied: already owned or address mismatch`,
    );
    return back("denied");
  }

  revalidateContactRoutes(requestId);
  return back("ok");
}
