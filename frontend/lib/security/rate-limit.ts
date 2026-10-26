import { db } from "@/lib/db/client";
import { rateLimits } from "@/lib/db/schema";
import { getIp } from "better-auth/api";
import { and, desc, eq, gt, isNotNull, sql } from "drizzle-orm";
import { headers } from "next/headers";
import { NextResponse } from "next/server";

/**
 * The reverse proxies directly in front of this app, as IPs/CIDRs.
 *
 * `X-Forwarded-For` is a chain, appended to by each hop. The client IP is the
 * entry counted back from the RIGHT past the hops we put there ourselves —
 * never the leftmost value, which the client writes and can forge.
 *
 * The DEFAULT is loopback + the RFC1918/ULA ranges a reverse proxy actually
 * lives on, which makes both normal topologies work out of the box:
 *   - no proxy      → header holds one value (Next fills it from the socket)  → used as is
 *   - one proxy     → "…client-claim…, <real client>" appended by the proxy   → real client
 *   - CDN → nginx   → "…, <cdn edge>, 10.0.0.5"                               → the CDN edge
 * The two-hop case still shares one bucket per CDN PoP rather than per client,
 * so set TRUSTED_PROXY to the CDN's ranges as well when you run one. What the
 * default must never do — and what an EMPTY trusted list used to do — is make
 * every chained request resolve to nothing and collapse the whole internet into
 * a single shared bucket.
 *
 * Trusting the private ranges by default is what every framework
 * does; the cost is that an attacker who is already INSIDE the private network
 * can forge the chain. Set TRUSTED_PROXY explicitly if that is in scope.
 */
export const TRUSTED_PROXIES = (
  process.env.TRUSTED_PROXY ??
  "127.0.0.0/8,::1/128,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16,fc00::/7"
)
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

/**
 * Best-effort client IP. **Treat the result as a spam signal, not as identity.**
 *
 * With no proxy in front, Next fills `X-Forwarded-For` from the socket only
 * when the client did not send one (`base-server.js`:
 * `req.headers['x-forwarded-for'] ??= socket.remoteAddress`), and the App Router
 * exposes no socket address to correct it — so a direct-exposure deployment
 * cannot distinguish a forged single value from an honest one. Anything that
 * must actually bound an attacker needs a second, non-IP dimension; for the
 * credential endpoints that is the per-account limit in lib/auth/auth.ts.
 *
 * Reuse better-auth's IP parser (already a dependency, and the same
 * one its own limiter uses) instead of a second hand-rolled XFF splitter — it
 * brings CIDR matching, IPv6 normalisation and the chain walk for free.
 */
export function clientIpFromHeaders(h: Headers): string {
  const ip = getIp(h, {
    advanced: {
      ipAddress: {
        ipAddressHeaders: ["x-forwarded-for", "x-real-ip"],
        trustedProxies: TRUSTED_PROXIES,
      },
    },
  });
  if (ip) return ip;

  // Every hop in the chain was trusted (an all-private LAN deployment), or the
  // header was unparsable. Fall back to the leftmost entry so honest clients
  // still land in distinct buckets instead of sharing one — forgeable, but a
  // forged single value already was.
  const leftmost = h.get("x-forwarded-for")?.split(",")[0]?.trim();
  return leftmost || h.get("x-real-ip")?.trim() || "unknown";
}

export async function getClientIp(): Promise<string> {
  // Note: headers() must be called from a Server Component or Route Handler context
  try {
    return clientIpFromHeaders(await headers());
  } catch (error) {
    console.error(
      "getClientIp: headers() unavailable in this context:",
      error instanceof Error ? error.message : String(error),
    );
    return "unknown";
  }
}

export type RateLimitResult =
  | { allowed: true; attempts: number }
  | { allowed: false; blockedUntil: Date; reason: "rate_limited" | "blocked" };

export async function checkRateLimit(opts: {
  ip: string;
  route: string;
  maxAttempts: number;
  windowSeconds: number;
  blockDurationSeconds: number;
}): Promise<RateLimitResult> {
  const { ip, route, maxAttempts, windowSeconds, blockDurationSeconds } = opts;

  const [existing] = await db
    .select()
    .from(rateLimits)
    .where(and(eq(rateLimits.ip, ip), eq(rateLimits.route, route)))
    .limit(1);

  // No record yet — first attempt is always allowed.
  if (!existing) {
    return { allowed: true, attempts: 0 };
  }

  const now = new Date();

  // Active block (manual or auto). Reads only — recordAttempt() rolls the
  // window/attempts over atomically on the next write.
  if (existing.blockedUntil) {
    const blockedUntil = new Date(existing.blockedUntil);
    if (blockedUntil > now) {
      return { allowed: false, blockedUntil, reason: "blocked" };
    }
    // Block expired → treat as a fresh window.
    return { allowed: true, attempts: 0 };
  }

  // Window expired → fresh window. No write here; the atomic increment in
  // recordAttempt() resets the counter (window_start only moves on rollover).
  const windowExpiry = new Date(
    new Date(existing.windowStart).getTime() + windowSeconds * 1000,
  );
  if (now > windowExpiry) {
    return { allowed: true, attempts: 0 };
  }

  // Over the limit inside the active window → set the block and reject. The
  // written blocked_until is deterministic, so concurrent writers converge.
  if (existing.attempts >= maxAttempts) {
    const blockedUntil = new Date(now.getTime() + blockDurationSeconds * 1000);
    await db
      .update(rateLimits)
      .set({ blockedUntil, updatedAt: now })
      .where(and(eq(rateLimits.ip, ip), eq(rateLimits.route, route)));
    return { allowed: false, blockedUntil, reason: "rate_limited" };
  }

  return { allowed: true, attempts: existing.attempts };
}

/**
 * Atomically increment the attempt counter for (ip, route). Race-free:
 * window_start is only set on insert or when the window has rolled over;
 * attempts increments inside the row lock. Returns the new attempt count
 * (0 if the write failed — fail-open so a DB hiccup never blocks a legitimate
 * request).
 *
 * This is the former `increment_rate_limit` plpgsql RPC inlined; the CASE
 * logic is a verbatim port.
 */
export async function recordAttempt(
  ip: string,
  route: string,
  windowSeconds = 600,
): Promise<number> {
  try {
    const rolled = sql`"rate_limits"."window_start" < now() - make_interval(secs => ${windowSeconds})`;
    const rows = await db
      .insert(rateLimits)
      .values({ ip, route, attempts: 1 })
      .onConflictDoUpdate({
        target: [rateLimits.ip, rateLimits.route],
        set: {
          attempts: sql`case when ${rolled} then 1 else "rate_limits"."attempts" + 1 end`,
          windowStart: sql`case when ${rolled} then now() else "rate_limits"."window_start" end`,
          blockedUntil: sql`case when ${rolled} then null else "rate_limits"."blocked_until" end`,
          updatedAt: sql`now()`,
        },
      })
      .returning({ attempts: rateLimits.attempts });

    return rows[0]?.attempts ?? 0;
  } catch (error) {
    console.error(
      "recordAttempt failed:",
      error instanceof Error ? error.message : String(error),
    );
    return 0;
  }
}

/**
 * Soft throttle: NEVER refuses, only makes the caller wait longer the further
 * past `softLimit` the bucket is (exponential, capped at `maxDelayMs`).
 *
 * This exists because a hard block on a bucket an attacker can aim at someone
 * else — "all sign-in attempts for admin@example.com" — is a denial of service
 * handed to that attacker. A delay costs the attacker throughput and costs the
 * legitimate owner at most `maxDelayMs` once. Returns the delay applied, in ms.
 *
 * A tarpit bounds RATE, not total attempts, and a client that opens N
 * connections in parallel gets N× the rate. It is paired with hard per-IP and
 * per-(account,IP) limits — it is the dimension that must never lock anyone out,
 * not the only defence. Upgrade path if distributed guessing shows up: a real
 * proof-of-work / CAPTCHA step on the same counter.
 */
export async function tarpit(opts: {
  bucket: string;
  route: string;
  softLimit: number;
  windowSeconds: number;
  maxDelayMs: number;
}): Promise<number> {
  const attempts = await recordAttempt(opts.bucket, opts.route, opts.windowSeconds);
  const over = attempts - opts.softLimit;
  if (over <= 0) return 0;
  const delayMs = Math.min(250 * 2 ** (over - 1), opts.maxDelayMs);
  await new Promise((resolve) => setTimeout(resolve, delayMs));
  return delayMs;
}

/**
 * How much of a route's budget the whole internet gets, relative to what one
 * IP gets. 20 means "one IP may do 5 bookings per window, the site as a whole
 * 100" — see `rateLimitGuard`. Raise it on a site with real public volume.
 */
const GLOBAL_BUDGET_FACTOR = Number(process.env.PUBLIC_WRITE_GLOBAL_FACTOR) || 20;

/**
 * One-call guard for public mutation routes. Checks every dimension, records
 * the attempt on all of them, and returns a ready-made 429 NextResponse when
 * the caller is blocked (or null when the request may proceed).
 *
 * THREE dimensions, because the first one alone bounds nobody:
 *
 *  1. client IP — a spam signal, not identity. On a directly-exposed
 *     deployment (no TRUSTED_PROXY) the caller writes `X-Forwarded-For`
 *     themselves, so rotating it mints a fresh bucket per request. This is the
 *     only dimension the four public write endpoints used to have, and an
 *     auditor walked straight through it.
 *  2. `subject` — the TARGET RESOURCE the write consumes (`slot:12`,
 *     `event:sommerfest`, `email:a@b.c`), never the caller's claimed identity.
 *     Scarce and not rotatable: an attacker who wants to fill one event's seats
 *     or bomb one inbox has to keep hitting the same subject. Aimable at a
 *     third party, so it blocks only for `windowSeconds` and self-heals.
 *  3. GLOBAL, always on — the dimension nobody can rotate, mirroring
 *     SIGN_UP_GLOBAL in lib/auth/auth.ts. This is what actually bounds an
 *     attacker who rotates both the header AND the target.
 *
 * Trade-off, deliberately taken (same one sign-up already takes): burning the
 * global budget pauses that one endpoint for everyone until the window rolls.
 * For a CMS that is far cheaper than unbounded anonymous row creation, it needs
 * no admin action to recover, and `PUBLIC_WRITE_GLOBAL_FACTOR` raises it.
 *
 * A shared counter is per-database, so it holds across app instances
 * for free. It cannot tell a flash crowd from an attack — if that starts
 * mattering, the upgrade is a proof-of-work/CAPTCHA step on the global bucket,
 * not a bigger number.
 *
 *   const limited = await rateLimitGuard({
 *     route: "public/foo", maxAttempts: 5, windowSeconds: 600,
 *     blockDurationSeconds: 1800, headers: request.headers, subject: `slot:${id}`,
 *   });
 *   if (limited) return limited;
 */
export async function rateLimitGuard(opts: {
  route: string;
  maxAttempts: number;
  windowSeconds: number;
  blockDurationSeconds: number;
  /** Custom 429 message prefix; defaults to "Zu viele Anfragen". */
  message?: string;
  /**
   * Request headers. Pass them — reading the IP from the Request instead of
   * `next/headers` works outside a request scope too (scripts, tests).
   */
  headers?: Headers;
  /** Target-resource bucket, see (2) above. Omit only when nothing is scarce. */
  subject?: string | null;
  /** Global budget override; defaults to `maxAttempts * PUBLIC_WRITE_GLOBAL_FACTOR`. */
  globalMaxAttempts?: number;
}): Promise<NextResponse | null> {
  const ip = opts.headers ? clientIpFromHeaders(opts.headers) : await getClientIp();

  const buckets = [
    { bucket: ip, route: opts.route, max: opts.maxAttempts, block: opts.blockDurationSeconds },
  ];
  if (opts.subject) {
    buckets.push({
      bucket: opts.subject,
      route: `${opts.route}:subject`,
      max: opts.maxAttempts,
      block: opts.windowSeconds,
    });
  }
  buckets.push({
    bucket: "global",
    route: `${opts.route}:global`,
    max: opts.globalMaxAttempts ?? opts.maxAttempts * GLOBAL_BUDGET_FACTOR,
    block: opts.windowSeconds,
  });

  for (const b of buckets) {
    const result = await checkRateLimit({
      ip: b.bucket,
      route: b.route,
      maxAttempts: b.max,
      windowSeconds: opts.windowSeconds,
      blockDurationSeconds: b.block,
    });
    if (result.allowed) continue;

    const minutesLeft = Math.ceil((result.blockedUntil.getTime() - Date.now()) / 60000);
    const prefix = opts.message ?? "Zu viele Anfragen";
    return NextResponse.json(
      {
        error: `${prefix}. Bitte warte ${minutesLeft} Minute${minutesLeft !== 1 ? "n" : ""}.`,
        blockedUntil: result.blockedUntil.toISOString(),
      },
      { status: 429 },
    );
  }

  // Only counted once every dimension let the request through, so a rejected
  // caller cannot keep pushing someone else's bucket up.
  for (const b of buckets) await recordAttempt(b.bucket, b.route, opts.windowSeconds);
  return null;
}

export async function resetAttempts(ip: string, route: string): Promise<void> {
  const now = new Date();
  await db
    .update(rateLimits)
    .set({ attempts: 0, blockedUntil: null, windowStart: now, updatedAt: now })
    .where(and(eq(rateLimits.ip, ip), eq(rateLimits.route, route)));
}

export async function blockIp(
  ip: string,
  route: string,
  durationSeconds: number,
): Promise<void> {
  const now = new Date();
  const blockedUntil = new Date(now.getTime() + durationSeconds * 1000);

  await db
    .insert(rateLimits)
    .values({ ip, route, attempts: 0, windowStart: now, blockedUntil })
    .onConflictDoUpdate({
      target: [rateLimits.ip, rateLimits.route],
      set: { blockedUntil, updatedAt: now },
    });
}

export async function unblockIp(ip: string, route?: string): Promise<void> {
  await db
    .update(rateLimits)
    .set({ blockedUntil: null, attempts: 0, updatedAt: new Date() })
    .where(
      route
        ? and(eq(rateLimits.ip, ip), eq(rateLimits.route, route))
        : eq(rateLimits.ip, ip),
    );
}

export async function getBlockedIps(): Promise<
  Array<{
    ip: string;
    route: string;
    attempts: number;
    blocked_until: string;
  }>
> {
  const rows = await db
    .select({
      ip: rateLimits.ip,
      route: rateLimits.route,
      attempts: rateLimits.attempts,
      blockedUntil: rateLimits.blockedUntil,
    })
    .from(rateLimits)
    .where(and(isNotNull(rateLimits.blockedUntil), gt(rateLimits.blockedUntil, new Date())))
    .orderBy(desc(rateLimits.blockedUntil));

  return rows.map((r) => ({
    ip: r.ip,
    route: r.route,
    attempts: r.attempts,
    blocked_until: r.blockedUntil!.toISOString(),
  }));
}

export async function getRecentAttempts(limit = 50): Promise<
  Array<{
    ip: string;
    route: string;
    attempts: number;
    window_start: string;
    blocked_until: string | null;
  }>
> {
  const rows = await db
    .select({
      ip: rateLimits.ip,
      route: rateLimits.route,
      attempts: rateLimits.attempts,
      windowStart: rateLimits.windowStart,
      blockedUntil: rateLimits.blockedUntil,
    })
    .from(rateLimits)
    .orderBy(desc(rateLimits.updatedAt))
    .limit(limit);

  return rows.map((r) => ({
    ip: r.ip,
    route: r.route,
    attempts: r.attempts,
    window_start: r.windowStart.toISOString(),
    blocked_until: r.blockedUntil ? r.blockedUntil.toISOString() : null,
  }));
}
