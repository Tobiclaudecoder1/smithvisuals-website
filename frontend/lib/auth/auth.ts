import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware, isAPIError } from "better-auth/api";
import { admin } from "better-auth/plugins/admin";
import { nextCookies } from "better-auth/next-js";
import { eq, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import * as authSchema from "@/lib/db/schema/auth";
import { getAuthConfig } from "@/lib/auth/auth-store";
import { SETUP_KEY_HEADER, verifySetupKey } from "@/lib/auth/setup-key";
import {
  checkRateLimit,
  clientIpFromHeaders,
  recordAttempt,
  resetAttempts,
  tarpit,
  TRUSTED_PROXIES,
} from "@/lib/security/rate-limit";
import { canSendMail, getSmtpConfigFromDb, sendMail } from "@/lib/email/smtp";
import { resetPasswordHtml, verifyEmailHtml } from "@/lib/email/templates";

/**
 * Send an auth mail and never let a failure pass unnoticed. `sendMail()`
 * resolves `{ok:false}` when SMTP is off or broken, so an ignored return value
 * means better-auth reports success while nothing was delivered.
 * With AUTH_DEBUG_LINKS=true the link is logged so the flow stays usable with
 * ENABLE_SMTP=false. That is an explicit opt-in and NOT keyed on NODE_ENV: a
 * staging box started with `next dev` would otherwise print working
 * account-takeover links to a log everyone can read.
 *
 * The "SMTP is off entirely" case is rejected up front by the before-hook, so
 * the user gets a real error instead of a false success. what is left
 * here is "SMTP is on but the send failed" — better-auth swallows throws from
 * these callbacks, so that one is logged, not surfaced. Surfacing it needs an
 * after-hook that rewrites the response; add it if flaky SMTP shows up.
 */
async function deliverAuthMail(opts: {
  kind: string;
  to: string;
  subject: string;
  html: string;
  url: string;
}) {
  const { ok, error } = await sendMail({
    to: opts.to,
    subject: opts.subject,
    html: opts.html,
  });
  if (ok) return;

  console.error(
    `[auth] ${opts.kind} email to ${opts.to} was NOT sent: ${error ?? "unknown error"}`,
  );
  if (process.env.AUTH_DEBUG_LINKS === "true") {
    console.warn(`[auth] AUTH_DEBUG_LINKS — ${opts.kind} link: ${opts.url}`);
  }
}

/**
 * Throttles for the unauthenticated credential endpoints.
 *
 * The client IP alone bounds nothing when the app is exposed directly: Next
 * fills `X-Forwarded-For` from the socket only if the client did not send one,
 * so rotating the header mints unlimited buckets. Every hard limit below is
 * therefore keyed on something the caller cannot rotate for free — but a hard
 * limit on a bucket an attacker can AIM AT SOMEONE ELSE (an account they do not
 * own) is a denial of service handed to that attacker, so those buckets get a
 * tarpit (delay, never refuse) instead.
 *
 * Reuses the existing rate_limits table — its `ip` column is just a
 * text bucket key, so `email:…` / `signup:global` live beside the real IPs.
 * Split the column if the admin "blocked IPs" view needs to tell them apart.
 */
type Limit = {
  maxAttempts: number;
  windowSeconds: number;
  blockDurationSeconds: number;
};

/**
 * Sign-in, per (ACCOUNT + client IP). Bounds guessing from one origin without
 * ever locking the owner out: an attacker rotating `X-Forwarded-For` only ever
 * blocks the bucket they are already in, and the owner — who signs in from
 * their own address — is in a different bucket that the attacker cannot reach.
 */
const SIGN_IN_PER_ACCOUNT_IP: Limit = {
  maxAttempts: 10,
  windowSeconds: 900,
  blockDurationSeconds: 900,
};

/**
 * Sign-in, per ACCOUNT across all IPs. This one an attacker CAN aim at a known
 * address, so it must never refuse — it only slows every further attempt down,
 * which caps distributed guessing at a few tries a second while costing the
 * legitimate owner at most 5 s once.
 */
const SIGN_IN_PER_ACCOUNT_TARPIT = {
  softLimit: 20,
  windowSeconds: 900,
  maxDelayMs: 5000,
};

/** Sign-up, per ACCOUNT: stops one address being spammed / enumerated. */
const SIGN_UP_PER_ACCOUNT: Limit = {
  maxAttempts: 3,
  windowSeconds: 3600,
  blockDurationSeconds: 3600,
};

/**
 * Sign-up, GLOBAL. The one dimension an attacker cannot rotate: every attempt
 * uses a fresh email and (without a trusted proxy) a fresh IP, so per-account
 * and per-IP budgets bound nothing at all and account creation was unbounded.
 *
 * Trade-off, deliberately taken: burning this budget pauses public registration
 * for everyone until the window rolls. For a CMS whose normal state is a handful
 * of accounts that is far cheaper than unbounded row creation, it self-heals
 * within the hour with no admin action, and the setup-key bootstrap below is
 * exempt so a fresh install can never be bricked by it. Raise it via
 * SIGNUP_MAX_PER_HOUR on a site that really does take public sign-ups.
 */
const SIGN_UP_GLOBAL: Limit = {
  maxAttempts: Number(process.env.SIGNUP_MAX_PER_HOUR) || 50,
  windowSeconds: 3600,
  blockDurationSeconds: 3600,
};

/**
 * Password-reset mail, per ACCOUNT. Aimable at a known address like the sign-in
 * limit is, but the thing it protects is the victim's INBOX, and the cost of
 * hitting it is bounded: sign-in itself is never blocked account-wide (above),
 * so the owner who knows their password is never locked out of the app.
 */
const RESET_PER_ACCOUNT: Limit = {
  maxAttempts: 5,
  windowSeconds: 3600,
  blockDurationSeconds: 3600,
};

/** Endpoints whose only observable effect is an outgoing mail. */
const MAIL_ONLY_PATHS = new Set([
  "/forget-password",
  "/request-password-reset",
  "/send-verification-email",
]);

const accountBucket = (email: string) => `email:${email.trim().toLowerCase()}`;

function bodyEmail(body: unknown): string | null {
  const email = (body as { email?: unknown } | undefined)?.email;
  return typeof email === "string" && email.trim() ? email : null;
}

/** Check a hard limit and reject with 429, or record the attempt and continue. */
async function enforce(
  bucket: string,
  route: string,
  limit: Limit,
  message: string,
): Promise<void> {
  const result = await checkRateLimit({ ip: bucket, route, ...limit });
  if (!result.allowed) {
    const minutes = Math.ceil((result.blockedUntil.getTime() - Date.now()) / 60000);
    throw new APIError("TOO_MANY_REQUESTS", {
      message: `${message} Bitte warte ${minutes} Minute${minutes !== 1 ? "n" : ""}.`,
    });
  }
  await recordAttempt(bucket, route, limit.windowSeconds);
}

// Eine feste Origin (BETTER_AUTH_URL) — oder, für Installationen ohne feste
// Domain wie PR-Vorschauen unter `<nr>.domain`, eine Positivliste von Hosts
// (BETTER_AUTH_ALLOWED_HOSTS, kommagetrennt, `*.` erlaubt). Dann bestimmt
// better-auth die Origin je Request, nimmt aber nur Hosts aus der Liste an.
const AUTH_ALLOWED_HOSTS = (process.env.BETTER_AUTH_ALLOWED_HOSTS ?? "")
  .split(",")
  .map((h) => h.trim())
  .filter(Boolean);

export const auth = betterAuth({
  baseURL: AUTH_ALLOWED_HOSTS.length
    ? {
        allowedHosts: AUTH_ALLOWED_HOSTS,
        protocol: "https",
        fallback: process.env.BETTER_AUTH_URL || undefined,
      }
    : process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,

  // SECONDARY, per-IP throttle. It runs inside `auth.handler`, so it covers
  // every /api/auth/* path and cannot be sidestepped by calling the catch-all
  // directly — but the IP it keys on is only as good as the X-Forwarded-For
  // chain (see `advanced.ipAddress` below and lib/security/rate-limit.ts), and
  // rotating that header buys a fresh bucket on a directly-exposed deployment.
  // What bounds an attacker who does that is the per-account / global limits in
  // `hooks` below.
  // In-memory store = per process. Multi-instance deploys need
  // `storage: "database"` (+ a rateLimit model) or a secondary storage.
  rateLimit: {
    enabled: true, // default is production-only; brute force works in dev too
    customRules: {
      "/sign-in/email": { window: 300, max: 5 },
      "/sign-up/email": { window: 3600, max: 5 },
    },
  },


  hooks: {
    // Runs for the HTTP catch-all AND for server-side `auth.api.*` calls — both
    // go through better-auth's dispatch pipeline, so neither path can skip this.
    before: createAuthMiddleware(async (ctx) => {
      const email = bodyEmail(ctx.body);
      const route = `auth${ctx.path}`;

      // Throttle first, so probing the gates below is itself bounded.
      if (ctx.path === "/sign-in/email" && email) {
        const account = accountBucket(email);
        await enforce(
          `${account}|${clientIpFromHeaders(ctx.headers ?? new Headers())}`,
          route,
          SIGN_IN_PER_ACCOUNT_IP,
          "Zu viele Fehlversuche für dieses Konto von dieser Adresse.",
        );
        await tarpit({ bucket: account, route: `${route}:global`, ...SIGN_IN_PER_ACCOUNT_TARPIT });
      }

      if (MAIL_ONLY_PATHS.has(ctx.path) && email) {
        await enforce(
          accountBucket(email),
          route,
          RESET_PER_ACCOUNT,
          "Zu viele Anfragen für dieses Konto.",
        );
      }

      // An endpoint whose entire product is an email must not answer 200 when
      // no email can leave the box. better-auth runs the send callbacks through
      // `runInBackgroundOrAwait`, which SWALLOWS whatever they throw and still
      // returns `{status:true}` — so the honest error has to be raised here,
      // before the endpoint runs, or the user gets a "check your inbox" screen
      // for a mail that was never sent. Sign-up is deliberately NOT in this
      // list: with `requireEmailVerification:false` the account is usable
      // without the mail, so failing it would break the SMTP-less default.
      if (MAIL_ONLY_PATHS.has(ctx.path) && !canSendMail(await getSmtpConfigFromDb())) {
        throw new APIError("SERVICE_UNAVAILABLE", {
          code: "SMTP_DISABLED",
          message:
            "E-Mail-Versand ist auf diesem Server nicht konfiguriert (SMTP deaktiviert).",
        });
      }

      // The `registrationDisabled` kill switch has to be enforced here, not
      // only in the sign-up page's Server Action: POST /api/auth/sign-up/email
      // reaches the same endpoint without ever touching that page.
      if (ctx.path === "/sign-up/email") {
        // The ONE exemption from every sign-up gate below: a request that
        // presents a valid setup key, i.e. the install bootstrap coming out of
        // `completeSetup()`. Without it, `registrationDisabled` or an exhausted
        // sign-up budget would make an admin-less install uncompletable.
        //
        // Safe to honour on the public endpoint too, because the key is
        // re-verified here against the DB — this trusts the SECRET, not the
        // caller. `verifySetupKey` short-circuits on a missing header, so the
        // normal path pays nothing for it. What used to stand here was
        // `if (await hasNoUsers()) return` plus an after-hook that promoted
        // whoever won that race: an unauthenticated first-come-first-served
        // handover of the whole install.
        if (await verifySetupKey(ctx.headers?.get(SETUP_KEY_HEADER))) return;

        const { registrationDisabled } = await getAuthConfig();
        if (registrationDisabled) {
          throw new APIError("FORBIDDEN", {
            message: "Die Registrierung ist derzeit nicht verfügbar.",
          });
        }

        await enforce(
          "signup:global",
          `${route}:global`,
          SIGN_UP_GLOBAL,
          "Auf diesem Server wurden zu viele Konten angelegt.",
        );
        if (email) {
          await enforce(
            accountBucket(email),
            route,
            SIGN_UP_PER_ACCOUNT,
            "Zu viele Registrierungsversuche für diese Adresse.",
          );
        }
      }

      // Never let the install reach zero admins. An admin-less install cannot be
      // administered again: `promoteFirstUserToAdmin` (correctly) only fires when
      // the account is the ONLY user, so a populated install with no admin is
      // unrecoverable through the app.
      //
      // This lives here rather than in the roles-page server action because the
      // action is only one of two ways in — POST /api/auth/admin/set-role reaches
      // the same endpoint directly, and did so with no check at all.
      if (ctx.path === "/admin/set-role") {
        const body = (ctx.body ?? {}) as { userId?: unknown; role?: unknown };
        const nextRole = typeof body.role === "string" ? body.role : "";
        const targetId = typeof body.userId === "string" ? body.userId : "";

        if (targetId && nextRole !== "admin") {
          const [target] = await db
            .select({ role: authSchema.user.role })
            .from(authSchema.user)
            .where(eq(authSchema.user.id, targetId))
            .limit(1);

          if (target?.role === "admin") {
            const [{ admins }] = await db
              .select({ admins: sql<number>`count(*)::int` })
              .from(authSchema.user)
              .where(eq(authSchema.user.role, "admin"));

            if (admins <= 1) {
              throw new APIError("BAD_REQUEST", {
                message:
                  "Der letzte Admin kann nicht herabgestuft werden. Lege zuerst einen weiteren Admin an.",
              });
            }
          }
        }
      }
    }),

    after: createAuthMiddleware(async (ctx) => {
      const email = bodyEmail(ctx.body);
      if (!email || isAPIError(ctx.context.returned)) return;
      const route = `auth${ctx.path}`;

      // A successful sign-in proves the caller owns the account, so drop both
      // per-account counters — otherwise a burst of guesses keeps eating into
      // the owner's budget long after they are back in.
      if (ctx.path === "/sign-in/email") {
        const account = accountBucket(email);
        await resetAttempts(
          `${account}|${clientIpFromHeaders(ctx.headers ?? new Headers())}`,
          route,
        );
        await resetAttempts(account, `${route}:global`);
        return;
      }

      // NOTE: no bootstrap promotion here. Admin rights come exclusively from
      // /setup + the setup key (lib/auth/setup.ts); a plain sign-up is a plain
      // user, whether or not the install has an admin yet.
    }),
  },

  database: drizzleAdapter(db, {
    provider: "pg",
    // Keys are better-auth model names, not SQL table names.
    schema: {
      user: authSchema.user,
      session: authSchema.session,
      account: authSchema.account,
      verification: authSchema.verification,
    },
  }),

  advanced: {
    // Let Postgres' gen_random_uuid() fill `id` → auth_user.id is a real uuid,
    // which is what the 13 legacy FK columns reference.
    database: { generateId: "uuid" },
    // Same list as lib/security/rate-limit.ts — shared, so better-auth's own
    // limiter resolves the client IP exactly the way ours does. With an EMPTY
    // list better-auth falls back to a single `no-trusted-ip` bucket for every
    // chained request, i.e. one global bucket for the whole internet.
    ipAddress: { trustedProxies: TRUSTED_PROXIES },
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true,
    // Matches the previous Supabase behaviour (sign-up auto-signs-in) and keeps
    // the template usable with ENABLE_SMTP=false, where no verification mail can
    // ever arrive. Consequence: a session email is NOT proof of ownership —
    // anyone can register someone else's address. Nothing may authorize on the
    // session email alone unless `user.emailVerified` is true
    // (see `ticketClaimEmail()` in lib/contact/utils.ts).
    requireEmailVerification: false,
    sendResetPassword: async ({ user, url }) => {
      await deliverAuthMail({
        kind: "password reset",
        to: user.email,
        subject: "Passwort zurücksetzen",
        html: resetPasswordHtml({ url }),
        url,
      });
    },
  },

  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await deliverAuthMail({
        kind: "email verification",
        to: user.email,
        subject: "E-Mail-Adresse bestätigen",
        html: verifyEmailHtml({ url }),
        url,
      });
    },
  },

  session: {
    // cookieCache is what lets the proxy read role/session without a DB hit.
    // Cost: role changes lag up to maxAge there — the layout/API guards below
    // always re-read, so no authorization decision depends on the cache.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },

  plugins: [
    admin({ defaultRole: "user", adminRoles: ["admin"] }),
    nextCookies(), // must stay last
  ],
});

export type Session = typeof auth.$Infer.Session;
