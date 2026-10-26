// ---------------------------------------------------------------------------
// Regression check for the unauthenticated credential endpoints.
//
//   npm run check:auth-throttle
//
// Drives `auth.handler` with real Requests, so this is the same dispatch
// pipeline (and the same before/after hooks) that POST /api/auth/* goes
// through, with a forgeable X-Forwarded-For under our control.
//
// The four properties asserted, each one a defect that was proven live:
//   1. sign-up is bounded even when X-Forwarded-For rotates on every attempt
//   2. brute force is bounded per (account, IP) but NEVER locks the owner out
//   3. honest clients behind a two-hop proxy do not share one rate-limit bucket
//   4. a plain sign-up NEVER yields an admin — not even on an empty install
// ---------------------------------------------------------------------------
import assert from "node:assert/strict";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

const BASE = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

// Read at import time by lib/auth/auth.ts, so it has to be set before it loads.
// 3 keeps the rotation test short; the shipped default is 50/hour.
process.env.SIGNUP_MAX_PER_HOUR ||= "3";

/**
 * `BOOTSTRAP_DB=1` runs the fresh-install assertions instead, which need an
 * EMPTY auth_user and are therefore destructive. Point DATABASE_URL at a
 * throwaway database:
 *
 *   docker exec -i nextcms-postgres-1 psql -U postgres -c 'create database bootstrapcheck'
 *   DATABASE_URL=postgresql://postgres:postgres@localhost:5433/bootstrapcheck \
 *     npm run db:setup && BOOTSTRAP_DB=1 npm run check:auth-throttle
 */
async function main() {
  const { eq, like, or } = await import("drizzle-orm");
  const { db } = await import("../lib/db/client");
  const { user: authUser } = await import("../lib/db/schema/auth");
  const { rateLimits } = await import("../lib/db/schema");
  const { auth } = await import("../lib/auth/auth");

  const TAG = "throttlecheck";
  const post = (path: string, body: unknown, xff: string) =>
    auth.handler(
      new Request(`${BASE}/api/auth${path}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: BASE,
          "x-forwarded-for": xff,
        },
        body: JSON.stringify(body),
      }),
    );

  const cleanup = async () => {
    await db.delete(authUser).where(like(authUser.email, `%${TAG}%`));
    await db
      .delete(rateLimits)
      .where(or(like(rateLimits.ip, `%${TAG}%`), like(rateLimits.ip, "signup:global")));
  };
  // --- 4. fresh-install bootstrap (destructive: needs an empty auth_user) --
  // The property flipped with the setup key: an empty install must NOT hand
  // admin to whoever signs up first. It used to, and that was a race anyone who
  // knew the URL could win. The whole bootstrap now lives in
  // scripts/check-setup-key.ts; what is asserted here is only that the old
  // auto-promotion is really gone from BOTH sign-up paths.
  if (process.env.BOOTSTRAP_DB === "1") {
    assert.equal(
      (await db.select().from(authUser)).length,
      0,
      "BOOTSTRAP_DB=1 needs an EMPTY auth_user — point DATABASE_URL at a throwaway DB",
    );
    // The attacker path: raw POST, never touches the sign-up page's action.
    const r = await post(
      "/sign-up/email",
      { email: `first.${TAG}@example.com`, password: "hunter2 hunter2", name: "f" },
      "45.13.37.9",
    );
    const [first] = await db.select().from(authUser);
    console.log(`  raw API sign-up on empty install: ${r.status}, role=${first?.role ?? "—"}`);
    assert.notEqual(
      first?.role,
      "admin",
      "a plain sign-up must never own the install — that is what /setup + the setup key are for",
    );

    // …and the second one just as little.
    await post(
      "/sign-up/email",
      { email: `second.${TAG}@example.com`, password: "hunter2 hunter2", name: "s" },
      "45.13.37.9",
    );
    const [second] = await db
      .select()
      .from(authUser)
      .where(eq(authUser.email, `second.${TAG}@example.com`));
    console.log(`  second sign-up: role=${second?.role ?? "—"}`);
    assert.notEqual(second?.role, "admin");
    console.log("bootstrap checks OK");
    return;
  }

  await cleanup();

  // --- 1. sign-up under X-Forwarded-For rotation -------------------------
  // Every attempt is a fresh email AND a fresh IP, so the per-account and
  // per-IP budgets bound nothing; only the global ceiling can.
  const codes: number[] = [];
  for (let i = 0; i < 8; i++) {
    const r = await post(
      "/sign-up/email",
      {
        email: `rot${i}.${TAG}@example.com`,
        password: "correct horse battery",
        name: "rot",
      },
      `198.51.100.${i + 1}`,
    );
    codes.push(r.status);
  }
  const created = codes.filter((c) => c < 400).length;
  console.log("  sign-up, rotating XFF:", codes.join(" "), `→ ${created} accounts`);
  assert.ok(
    codes.includes(429),
    "rotating X-Forwarded-For must still hit the global sign-up ceiling",
  );
  assert.ok(created < 8, "the global ceiling must actually stop account creation");

  // --- 2. brute force is bounded, the owner is never locked out ----------
  const victim = `victim.${TAG}@example.com`;
  const password = "the real password 42";
  await cleanup(); // the global sign-up budget above is spent; start clean
  await post("/sign-up/email", { email: victim, password, name: "v" }, "203.0.113.1");
  assert.ok(
    (await db.select().from(authUser).where(eq(authUser.email, victim))).length,
    "test fixture user must exist",
  );

  const attacker: number[] = [];
  for (let i = 0; i < 14; i++) {
    const r = await post(
      "/sign-in/email",
      { email: victim, password: `guess-${i}` },
      "45.13.37.9", // the attacker's own address
    );
    attacker.push(r.status);
  }
  console.log("  attacker guesses from one IP:", attacker.join(" "));
  assert.equal(attacker.at(-1), 429, "guessing from one IP must get blocked");

  // The owner, with the CORRECT password, from their own address. This is the
  // renewable-lockout regression: it used to be 429 no matter what.
  const owner = await post("/sign-in/email", { email: victim, password }, "203.0.113.1");
  console.log("  owner, correct password, own IP:", owner.status);
  assert.equal(owner.status, 200, "the owner must never be locked out by an attacker");

  // Even from an address the attacker HAS burned, the account-wide dimension is
  // a tarpit, so a correct password still gets through (just slower).
  const owner2 = await post("/sign-in/email", { email: victim, password }, "8.8.8.8");
  console.log("  owner, correct password, fresh IP:", owner2.status);
  assert.equal(owner2.status, 200);

  // --- 2b. the same attack with a ROTATING X-Forwarded-For ---------------
  // Every per-IP bucket is fresh, so nothing can hard-block without also
  // blocking the owner. The account-wide tarpit is what bounds it: it never
  // refuses, it just makes each further guess cost more wall clock.
  const timings: number[] = [];
  for (let i = 0; i < 24; i++) {
    const t = Date.now();
    await post(
      "/sign-in/email",
      { email: victim, password: `rot-guess-${i}` },
      `45.13.${i}.9`,
    );
    timings.push(Date.now() - t);
  }
  console.log("  rotating-XFF guesses, ms each:", timings.join(" "));
  assert.ok(
    timings.at(-1)! > timings[0]! + 1000,
    "distributed guessing against one account must get slower, not faster",
  );
  // …and the owner still gets in, which is the whole point.
  const owner3 = await post("/sign-in/email", { email: victim, password }, "203.0.113.1");
  console.log("  owner after the distributed attack:", owner3.status);
  assert.equal(owner3.status, 200);

  // --- 3. two honest clients behind one proxy chain ----------------------
  const { clientIpFromHeaders } = await import("../lib/security/rate-limit");
  const bucketA = clientIpFromHeaders(
    new Headers({ "x-forwarded-for": "1.1.1.1, 198.51.100.9, 10.0.0.5" }),
  );
  const bucketB = clientIpFromHeaders(
    new Headers({ "x-forwarded-for": "2.2.2.2, 198.51.100.10, 10.0.0.5" }),
  );
  console.log(`  two-hop proxy buckets: ${bucketA} vs ${bucketB}`);
  assert.notEqual(bucketA, bucketB, "honest clients must not share one bucket");

  await cleanup();
  console.log("auth throttle checks OK");
}

main().then(
  () => process.exit(0),
  (err) => {
    console.error(err);
    process.exit(1);
  },
);
