// ---------------------------------------------------------------------------
// Regression check for the install bootstrap (/setup + setup key).
//
//   npm run check setup-key
//
// The defect this replaces was live: an install with no users handed admin to
// whoever signed up first — an unauthenticated, first-come-first-served
// takeover of the whole CMS. Admin now requires a secret that exists only in
// the server log, so what has to stay true is:
//
//   1. /setup is CLOSED as soon as the install has an admin
//   2. an invalid, empty or expired key never creates one
//   3. a valid key does — exactly once, then it is consumed
//   4. the key (and only the key) lifts the sign-up gates for the bootstrap
//
// 1 and 2 run against any database. 3 and 4 create the admin, so they need an
// EMPTY install and are gated behind BOOTSTRAP_DB=1:
//
//   docker exec -i nextcms-postgres-1 psql -U postgres -c 'create database bootstrapcheck'
//   DATABASE_URL=postgresql://postgres:postgres@localhost:5433/bootstrapcheck \
//     npm run db:setup && BOOTSTRAP_DB=1 npm run check setup-key
// ---------------------------------------------------------------------------
import assert from "node:assert/strict";
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

const BASE = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

async function main() {
  const { eq, like, or } = await import("drizzle-orm");
  const { db } = await import("../lib/db/client");
  const { user: authUser } = await import("../lib/db/schema/auth");
  const { rateLimits, systemSettings } = await import("../lib/db/schema");
  const { auth } = await import("../lib/auth/auth");
  const setupKey = await import("../lib/auth/setup-key");
  const { completeSetup } = await import("../lib/auth/setup");

  // --- 2. nothing that is not the key is the key ---------------------------
  for (const bogus of [null, undefined, "", "   ", "not-a-key", "AAAA-AAAA-AAAA-AAAA-AAAA-AAAA"]) {
    assert.equal(
      await setupKey.verifySetupKey(bogus),
      false,
      `verifySetupKey must reject ${JSON.stringify(bogus)}`,
    );
  }
  console.log("  invalid keys rejected");

  const installHasAdmin = await setupKey.hasAdmin();

  // --- 1. an install that is set up offers no bootstrap --------------------
  if (installHasAdmin) {
    assert.equal(
      await setupKey.ensureSetupKey(),
      null,
      "an install WITH an admin must not mint a setup key",
    );
    const result = await completeSetup({
      key: "ABCD-EFGH-JKMN-PQRS-TVWX-YZ23",
      email: "setupcheck@example.com",
      password: "correct horse battery",
    });
    assert.ok(result.error, "completeSetup must refuse once an admin exists");
    console.log(`  install already set up → refused: "${result.error}"`);
  } else {
    console.log("  install has no admin — skipping the 'already set up' assertions");
  }

  if (process.env.BOOTSTRAP_DB !== "1") {
    console.log("setup-key checks OK (run with BOOTSTRAP_DB=1 for the full bootstrap)");
    return;
  }

  // --- 3 + 4. the full bootstrap, on an empty install ----------------------
  assert.ok(!installHasAdmin, "BOOTSTRAP_DB=1 needs an install WITHOUT an admin");
  assert.equal(
    (await db.select().from(authUser)).length,
    0,
    "BOOTSTRAP_DB=1 needs an EMPTY auth_user — point DATABASE_URL at a throwaway DB",
  );

  const TAG = "setupcheck";
  const email = `admin.${TAG}@example.com`;
  const cleanup = async () => {
    await db.delete(authUser).where(like(authUser.email, `%${TAG}%`));
    await db
      .delete(rateLimits)
      .where(
        or(like(rateLimits.ip, `%${TAG}%`), like(rateLimits.ip, "signup:global")),
      );
  };
  await cleanup();

  const minted = await setupKey.ensureSetupKey();
  assert.ok(minted, "an install without an admin must mint a setup key");
  assert.ok(minted.created, "the first ensureSetupKey() call creates the key");
  assert.match(
    minted.key,
    /^[A-HJ-NP-TV-Z2-9]{4}(-[A-HJ-NP-TV-Z2-9]{4}){5}$/,
    "key format",
  );
  console.log(`  minted ${minted.key} (valid until ${minted.expiresAt.toISOString()})`);

  const again = await setupKey.ensureSetupKey();
  assert.equal(again?.key, minted.key, "a valid key must not be rotated away");
  assert.equal(again?.created, false, "…and must not be reported as new");

  // 4. The key is what lifts the sign-up gates. Proven by blocking the global
  //    sign-up budget outright: without the header the endpoint must 429, with
  //    it the bootstrap must still get through. (No `registrationDisabled`
  //    toggling here — that would mutate a real setting; rate_limits is
  //    ephemeral by design.)
  const blockedUntil = new Date(Date.now() + 60 * 60 * 1000);
  await db.insert(rateLimits).values({
    ip: "signup:global",
    route: "auth/sign-up/email:global",
    attempts: 9999,
    windowStart: new Date(),
    blockedUntil,
  });

  const signUp = (headers: Record<string, string>, addr: string) =>
    auth.handler(
      new Request(`${BASE}/api/auth/sign-up/email`, {
        method: "POST",
        headers: { "content-type": "application/json", origin: BASE, ...headers },
        body: JSON.stringify({
          email: `gate.${TAG}@example.com`,
          password: "correct horse battery",
          name: addr,
        }),
      }),
    );

  const blocked = await signUp({}, "no-key");
  console.log(`  sign-up without the key while the budget is burnt: ${blocked.status}`);
  assert.equal(blocked.status, 429, "the global sign-up ceiling must still bite");

  const bypass = await signUp(
    { [setupKey.SETUP_KEY_HEADER]: minted.key },
    "with-key",
  );
  console.log(`  sign-up carrying the setup key: ${bypass.status}`);
  assert.ok(
    bypass.status < 400,
    "a valid setup key must lift the sign-up gates — otherwise /setup cannot complete a locked-down install",
  );
  const [gateUser] = await db
    .select()
    .from(authUser)
    .where(eq(authUser.email, `gate.${TAG}@example.com`));
  assert.notEqual(
    gateUser?.role,
    "admin",
    "the exemption is a rate-limit bypass, NOT a promotion — only completeSetup() promotes",
  );
  await db.delete(authUser).where(eq(authUser.email, `gate.${TAG}@example.com`));

  // 3. Wrong key, then the real one.
  const wrong = await completeSetup({
    key: "ABCD-EFGH-JKMN-PQRS-TVWX-YZ23",
    email,
    password: "correct horse battery",
  });
  assert.ok(wrong.error, "a wrong key must not create an admin");
  assert.equal((await db.select().from(authUser)).length, 0, "…and no account either");
  console.log(`  wrong key → "${wrong.error}"`);

  const ok = await completeSetup({
    key: minted.key.toLowerCase().replace(/-/g, " "), // Tippkomfort muss tragen
    email,
    password: "correct horse battery",
  });
  assert.equal(ok.error, null, `completeSetup failed: ${ok.error}`);
  const [admin] = await db.select().from(authUser).where(eq(authUser.email, email));
  assert.equal(admin?.role, "admin", "the setup key must produce an admin");
  assert.equal(admin?.emailVerified, true);
  console.log(`  ${email} is admin`);

  // The key is spent — and stays spent.
  const [leftover] = await db
    .select()
    .from(systemSettings)
    .where(eq(systemSettings.key, "setup_key"));
  assert.equal(leftover, undefined, "a used setup key must be deleted, not reused");

  const replay = await completeSetup({
    key: minted.key,
    email: `second.${TAG}@example.com`,
    password: "correct horse battery",
  });
  assert.ok(replay.error, "the key must not work twice");
  assert.equal(await setupKey.ensureSetupKey(), null, "…and no new one is minted");
  console.log(`  replay → "${replay.error}"`);

  await db.delete(rateLimits).where(eq(rateLimits.ip, "signup:global"));
  console.log("bootstrap checks OK");
}

void main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exit(1);
  });
