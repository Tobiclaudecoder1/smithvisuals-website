import Loading from "@/components/layout/loading";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { auth } from "@/lib/auth/auth";
import { db } from "@/lib/db/client";
import { user as authUser } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { listCustomRoles, normalizeRoleKey } from "@/lib/admin/roles";

export const metadata = { title: "Benutzer anlegen | Admin" };

type AdminAddUserPageProps = {
  searchParams?: Promise<{ error?: string }>;
};

async function createUserAction(formData: FormData) {
  "use server";

  await requireAdminAccess("users.manage");

  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") ?? "").trim();
  const role = normalizeRoleKey(formData.get("role")) || "user";
  const customRoles = await listCustomRoles();
  if (role !== "admin" && role !== "user" && !customRoles.some((item) => item.key === role)) {
    throw new Error("Unbekannte Rolle.");
  }

  if (!email || !password) {
    redirect(
      `/admin/users/add?error=${encodeURIComponent("Email und Passwort sind erforderlich.")}`,
    );
  }

  try {
    // Requires the caller's admin session — enforced by the admin plugin.
    const created = await auth.api.createUser({
      headers: await headers(),
      body: { email, password, name: email, role: role === "admin" ? "admin" : "user" },
    });
    // better-auth has no `email_confirm` flag; admin-created accounts keep the
    // old behaviour of skipping verification.
    await db
      .update(authUser)
      .set({ emailVerified: true, role })
      .where(eq(authUser.id, created.user.id));
  } catch (error: unknown) {
    redirect(
      `/admin/users/add?error=${encodeURIComponent(error instanceof Error ? error.message : "User konnte nicht erstellt werden.")}`,
    );
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin/users/roles");
  redirect("/admin/users?created=1");
}

export default function AdminAddUserPage(props: AdminAddUserPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Formular wird geladen …" animation="spinner" />
        </div>
      }
    >
      <AdminAddUserContent {...props} />
    </Suspense>
  );
}

async function AdminAddUserContent({ searchParams }: AdminAddUserPageProps) {
  await requireAdminAccess("users.manage");
  const params = searchParams ? await searchParams : undefined;
  const customRoles = await listCustomRoles();

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-10">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Benutzer anlegen</h1>
          <p className="text-sm text-muted-foreground">
            Erstellt einen Benutzer und weist eine System- oder eigene Rolle zu.
          </p>
        </div>
        <Link
          href="/admin/users"
          className="rounded-md border border-border bg-card px-3 py-2 text-sm hover:bg-accent"
        >
          Zurück zu Benutzer
        </Link>
      </div>

      {params?.error ? (
        <p className="mt-4 rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
          {decodeURIComponent(params.error)}
        </p>
      ) : null}

      <section className="mt-6 rounded-md border border-border bg-card p-6">
        <form className="grid gap-4" action={createUserAction}>
          <div className="grid gap-2">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              placeholder="name@example.com"
              required
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div className="grid gap-2">
            <label htmlFor="password" className="text-sm font-medium">
              Passwort
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            />
          </div>

          <div className="grid gap-2">
            <label htmlFor="role" className="text-sm font-medium">
              Rolle
            </label>
            <select
              id="role"
              name="role"
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
              defaultValue="user"
            >
              <option value="user">user</option>
              {customRoles.map((role) => <option key={role.key} value={role.key}>{role.name}</option>)}
              <option value="admin">admin</option>
            </select>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
            >
              Benutzer speichern
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
