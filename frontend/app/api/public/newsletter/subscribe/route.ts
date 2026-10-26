import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import * as input from "@/lib/security/input";
import { getModuleConfig } from "@/lib/modules/module-store";
import { subscribeNewsletter } from "@/lib/newsletter/repository";

export async function POST(req: NextRequest) {
  const config = await getModuleConfig();
  if (!config.newsletter) {
    return NextResponse.json(
      { error: "Newsletter module disabled" },
      { status: 404 },
    );
  }

  const parsed = await input.readJsonBody<Record<string, unknown>>(req);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body ?? {};

  let email: string;
  let name: string | null;
  let source: string | null;
  let categories: string[] | undefined;
  try {
    email = input.email(body.email);
    name = input.text(body.name, "name", { max: 120 });
    source = input.text(body.source, "source", { max: 64 });
    categories = Array.isArray(body.categories)
      ? body.categories.slice(0, 20).map((c, i) => input.text(c, `categories[${i}]`, { max: 64, required: true })!)
      : undefined;
  } catch (error) {
    const response = input.invalidInputResponse(error);
    if (response) return response;
    throw error;
  }

  // The subscriber address is the thing being spent here — it is the inbox that
  // gets bombed, and it cannot be rotated by an attacker aiming at one victim
  // the way X-Forwarded-For can. 3 attempts / 10 min per IP AND per address.
  const limited = await rateLimitGuard({
    route: "newsletter_subscribe",
    maxAttempts: 3,
    windowSeconds: 600,
    blockDurationSeconds: 3600,
    headers: req.headers,
    subject: `email:${email}`,
  });
  if (limited) return limited;

  try {
    // Link the row to an account only when the session provably OWNS this
    // address: signing in does not entitle you to `{email: victim@example.com}`.
    // Without this, a signed-in caller could stamp their own user_id onto a
    // stranger's subscription (new row, or one being re-activated — see
    // subscribeNewsletter's `userId ?? existing.user_id`) and thereby claim it.
    // Unverified is not ownership: sign-up does not require verification here,
    // so an unverified session email proves only that someone typed it.
    let userId: string | undefined;
    try {
      const user = await getCurrentUser();
      if (user?.emailVerified && user.email?.trim().toLowerCase() === email) {
        userId = user.id;
      }
    } catch (err) {
      console.error("[newsletter] session lookup failed:", err);
    }

    const result = await subscribeNewsletter(
      email,
      name ?? undefined,
      userId,
      categories,
      source ?? "public_form",
    );

    if (!result.ok) {
      if ("alreadySubscribed" in result && result.alreadySubscribed) {
        return NextResponse.json({ ok: false, alreadySubscribed: true }, { status: 200 });
      }
      const errorMsg = "error" in result ? result.error : "Fehler beim Anmelden.";
      return NextResponse.json({ error: errorMsg }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[newsletter] subscribe failed:", err);
    return NextResponse.json({ error: "Interner Fehler." }, { status: 500 });
  }
}
