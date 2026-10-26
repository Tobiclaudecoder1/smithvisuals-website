// ---------------------------------------------------------------------------
// Create (or promote) an admin user in better-auth.
// Role is read by lib/admin/require-admin.ts from auth_user.role === "admin".
//
//   node_modules/.bin/tsx scripts/create-admin.ts <email> <password>
//
// Idempotent: if the email already exists, it is promoted to admin (+ pw reset).
// Runs without a session — it talks to better-auth's internal adapter directly.
// ---------------------------------------------------------------------------
import { loadProjectEnv } from "./load-env";

loadProjectEnv();

async function main() {
  const [, , emailArg, password] = process.argv;
  if (!emailArg || !password) {
    console.error("usage: tsx scripts/create-admin.ts <email> <password>");
    process.exit(1);
  }
  const email = emailArg.trim().toLowerCase();

  // Imported after loadProjectEnv() so DATABASE_URL / BETTER_AUTH_* are set.
  const { auth } = await import("../lib/auth/auth");
  const { db } = await import("../lib/db/client");
  const { user } = await import("../lib/db/schema/auth");
  const { eq } = await import("drizzle-orm");

  const ctx = await auth.$context;

  const [existing] = await db.select().from(user).where(eq(user.email, email)).limit(1);

  if (existing) {
    await ctx.internalAdapter.updateUser(existing.id, {
      role: "admin",
      emailVerified: true,
    });
    // internalAdapter.updateUser does not hash passwords — do it explicitly.
    const hash = await ctx.password.hash(password);
    await ctx.internalAdapter.updatePassword(existing.id, hash);
    console.log(
      JSON.stringify(
        { ok: true, action: "promoted-existing", email, id: existing.id },
        null,
        2,
      ),
    );
  } else {
    const created = await auth.api.signUpEmail({
      body: { email, password, name: email },
    });
    await db
      .update(user)
      .set({ role: "admin", emailVerified: true })
      .where(eq(user.id, created.user.id));
    console.log(
      JSON.stringify({ ok: true, action: "created", email, id: created.user.id }, null, 2),
    );
  }

  process.exit(0);
}

void main().catch((e) => {
  console.error(e instanceof Error ? e.message : String(e));
  process.exit(1);
});
