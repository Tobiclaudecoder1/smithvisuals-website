import Link from "next/link";
import { extractUserRole, requireAdminAccess } from "@/lib/admin/require-admin";
import { firstAdminPath } from "@/lib/admin/permissions";
import { permissionsForRole } from "@/lib/admin/roles";

export const metadata = { title: "Zugriff verweigert | Admin" };

export default async function ForbiddenPage() {
  const user = await requireAdminAccess();
  const permissions = await permissionsForRole(extractUserRole(user));
  const back = firstAdminPath(permissions) ?? "/";
  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl items-center px-6 py-16">
      <section className="w-full rounded-md border border-border bg-card p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-destructive">403</p>
        <h1 className="mt-2 text-2xl font-semibold">Keine Berechtigung</h1>
        <p className="mt-3 text-sm text-muted-foreground">Deine Rolle erlaubt diesen Admin-Bereich nicht.</p>
        <Link href={back} className="mt-6 inline-flex rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Zum erlaubten Bereich</Link>
      </section>
    </main>
  );
}
