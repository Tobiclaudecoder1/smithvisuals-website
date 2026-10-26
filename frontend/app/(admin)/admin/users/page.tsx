import Loading from "@/components/layout/loading";
import { listAllManagedUsers } from "@/lib/admin/users";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import Link from "next/link";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "Benutzerverwaltung | Admin" };

type AdminUsersPageProps = {
  searchParams?: Promise<{
    created?: string;
    updated?: string;
    error?: string;
  }>;
};

export default function AdminUsersPage(props: AdminUsersPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Benutzer werden geladen …" animation="spinner" />
        </div>
      }
    >
      <AdminUsersContent {...props} />
    </Suspense>
  );
}

async function AdminUsersContent({ searchParams }: AdminUsersPageProps) {
  noStore();
  await requireAdminAccess();

  const params = searchParams ? await searchParams : undefined;
  const users = await listAllManagedUsers();

  const adminCount = users.filter((user) => user.role === "admin").length;
  const defaultCount = users.length - adminCount;

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Benutzerverwaltung</h1>
          <p className="text-sm text-muted-foreground">
            Alle better-auth-User inkl. Rolle aus <code>auth_user.role</code>.
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/admin/users/add"
            className="rounded-md border border-border bg-card px-3 py-2 text-sm hover:bg-accent"
          >
            Benutzer anlegen
          </Link>
          <Link
            href="/admin/users/roles"
            className="rounded-md border border-border bg-card px-3 py-2 text-sm hover:bg-accent"
          >
            Rollen
          </Link>
        </div>
      </div>

      {params?.created ? (
        <p className="mt-4 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
          User wurde erfolgreich erstellt.
        </p>
      ) : null}

      {params?.updated ? (
        <p className="mt-4 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
          Rolle wurde erfolgreich aktualisiert.
        </p>
      ) : null}

      {params?.error ? (
        <p className="mt-4 rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
          {decodeURIComponent(params.error)}
        </p>
      ) : null}

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <article className="rounded-md border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Gesamt</p>
          <p className="mt-2 text-2xl font-semibold">{users.length}</p>
        </article>
        <article className="rounded-md border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Admins</p>
          <p className="mt-2 text-2xl font-semibold text-blue-600 dark:text-blue-400">
            {adminCount}
          </p>
        </article>
        <article className="rounded-md border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Benutzer</p>
          <p className="mt-2 text-2xl font-semibold">{defaultCount}</p>
        </article>
      </section>

      <section className="mt-6 rounded-md border border-border bg-card p-5">
        <h2 className="text-lg font-medium">Benutzer</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[780px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="px-3 py-2 font-medium">ID</th>
                <th className="px-3 py-2 font-medium">E-Mail</th>
                <th className="px-3 py-2 font-medium">Rolle</th>
                <th className="px-3 py-2 font-medium">Erstellt</th>
                <th className="px-3 py-2 font-medium">Letzte Anmeldung</th>
                <th className="px-3 py-2 font-medium">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-border/60">
                  <td className="px-3 py-2 font-mono text-xs">{user.id}</td>
                  <td className="px-3 py-2">{user.email}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-1 text-xs ${
                        user.role === "admin"
                          ? "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                          : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      {user.role}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {user.createdAt
                      ? new Date(user.createdAt).toLocaleString("de-DE")
                      : "-"}
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {user.lastSignInAt
                      ? new Date(user.lastSignInAt).toLocaleString("de-DE")
                      : "-"}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/admin/users/${user.id}`}
                        className="underline underline-offset-4"
                      >
                        Details
                      </Link>
                      <Link
                        href={`/admin/users/roles?user=${user.id}`}
                        className="underline underline-offset-4"
                      >
                        Rolle bearbeiten
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
