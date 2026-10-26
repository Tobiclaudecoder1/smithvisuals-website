import { eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db/client";
import { adminRoleAudit, adminRoles, user as authUser } from "@/lib/db/schema/auth";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { ADMIN_PERMISSIONS, normalizePermissions } from "@/lib/admin/permissions";
import { listCustomRoles, normalizeRoleKey } from "@/lib/admin/roles";

export const metadata = { title: "Rollen & Rechte | Admin" };

function done(message: string): never {
  revalidatePath("/admin/users/roles");
  redirect(`/admin/users/roles?message=${encodeURIComponent(message)}`);
}

function fail(message: string): never {
  redirect(`/admin/users/roles?error=${encodeURIComponent(message)}`);
}

async function saveRole(formData: FormData) {
  "use server";
  const actor = await requireAdminAccess("roles.manage");
  const originalKey = normalizeRoleKey(formData.get("originalKey"));
  const key = normalizeRoleKey(formData.get("key"));
  const name = String(formData.get("name") ?? "").trim().slice(0, 100);
  const description = String(formData.get("description") ?? "").trim().slice(0, 500) || null;
  const permissions = normalizePermissions(formData.getAll("permissions"));
  if (!key || !name || key === "admin" || key === "user") fail("Ungültiger Rollen-Key oder Name.");

  const [before] = originalKey
    ? await db.select().from(adminRoles).where(eq(adminRoles.key, originalKey)).limit(1)
    : [];

  if (originalKey && originalKey !== key) {
    await db.transaction(async (tx) => {
      const [exists] = await tx.select({ key: adminRoles.key }).from(adminRoles).where(eq(adminRoles.key, key)).limit(1);
      if (exists) fail("Dieser Rollen-Key existiert bereits.");
      await tx.insert(adminRoles).values({ key, name, description, permissions });
      await tx.update(authUser).set({ role: key, updatedAt: new Date() }).where(eq(authUser.role, originalKey));
      await tx.delete(adminRoles).where(eq(adminRoles.key, originalKey));
      await tx.insert(adminRoleAudit).values({ actorUserId: actor.id, roleKey: key, action: "role.rename", before: before ?? null, after: { key, name, description, permissions } });
    });
  } else {
    await db.transaction(async (tx) => {
      await tx.insert(adminRoles).values({ key, name, description, permissions, updatedAt: new Date() })
        .onConflictDoUpdate({ target: adminRoles.key, set: { name, description, permissions, updatedAt: new Date() } });
      await tx.insert(adminRoleAudit).values({ actorUserId: actor.id, roleKey: key, action: before ? "role.update" : "role.create", before: before ?? null, after: { key, name, description, permissions } });
    });
  }
  done("Rolle gespeichert.");
}

async function deleteRole(formData: FormData) {
  "use server";
  const actor = await requireAdminAccess("roles.manage");
  const key = normalizeRoleKey(formData.get("key"));
  if (!key || key === "admin" || key === "user") fail("Systemrollen können nicht gelöscht werden.");
  const [{ users }] = await db.select({ users: sql<number>`count(*)::int` }).from(authUser).where(eq(authUser.role, key));
  if (users > 0) fail("Die Rolle ist noch Benutzern zugewiesen.");
  const [before] = await db.select().from(adminRoles).where(eq(adminRoles.key, key)).limit(1);
  await db.transaction(async (tx) => {
    await tx.delete(adminRoles).where(eq(adminRoles.key, key));
    await tx.insert(adminRoleAudit).values({ actorUserId: actor.id, roleKey: key, action: "role.delete", before: before ?? null });
  });
  done("Rolle gelöscht.");
}

async function assignRole(formData: FormData) {
  "use server";
  const actor = await requireAdminAccess("roles.manage");
  const userId = String(formData.get("userId") ?? "").trim();
  const role = normalizeRoleKey(formData.get("role")) || "user";
  if (!userId) fail("Benutzer fehlt.");

  const customRoles = await listCustomRoles();
  if (role !== "admin" && role !== "user" && !customRoles.some((item) => item.key === role)) {
    fail("Unbekannte Rolle.");
  }
  const [targetBefore] = await db.select({ role: authUser.role }).from(authUser).where(eq(authUser.id, userId)).limit(1);
  if (!targetBefore) fail("Benutzer nicht gefunden.");
  if (role !== "admin") {
    const [[target], [{ admins }]] = await Promise.all([
      db.select({ role: authUser.role }).from(authUser).where(eq(authUser.id, userId)).limit(1),
      db.select({ admins: sql<number>`count(*)::int` }).from(authUser).where(eq(authUser.role, "admin")),
    ]);
    if (target?.role === "admin" && admins <= 1) fail("Der letzte Administrator kann nicht herabgestuft werden.");
  }
  if (userId === actor.id && role !== "admin") {
    const nextPermissions = customRoles.find((item) => item.key === role)?.permissions ?? [];
    if (!nextPermissions.includes("roles.manage")) fail("Du kannst dir das Recht zur Rollenverwaltung nicht selbst entziehen.");
  }
  await db.transaction(async (tx) => {
    await tx.update(authUser).set({ role, updatedAt: new Date() }).where(eq(authUser.id, userId));
    await tx.insert(adminRoleAudit).values({ actorUserId: actor.id, targetUserId: userId, roleKey: role, action: "user.role.assign", before: { role: targetBefore.role }, after: { role } });
  });
  done("Benutzerrolle aktualisiert.");
}

export default async function RolesPage({ searchParams }: { searchParams: Promise<{ message?: string; error?: string }> }) {
  await requireAdminAccess("roles.manage");
  const [{ message, error }, roles, users, audit] = await Promise.all([
    searchParams,
    listCustomRoles(),
    db.select({ id: authUser.id, email: authUser.email, name: authUser.name, role: authUser.role })
      .from(authUser).orderBy(authUser.email),
    db.select().from(adminRoleAudit).orderBy(sql`${adminRoleAudit.createdAt} desc`).limit(30),
  ]);
  const groups = Map.groupBy(ADMIN_PERMISSIONS, (permission) => permission.group);
  const roleOptions = [
    { key: "user", name: "Benutzer (kein Admin-Zugriff)" },
    ...roles.map((role) => ({ key: role.key, name: role.name })),
    { key: "admin", name: "Administrator (alle Rechte)" },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <h1 className="text-2xl font-semibold">Rollen & Rechte</h1>
      <p className="mt-1 text-sm text-muted-foreground">Eigene Rollen steuern Admin-Routen, API-Zugriff und sichtbare Navigation.</p>
      {message ? <p className="mt-4 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm">{message}</p> : null}
      {error ? <p className="mt-4 rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">{error}</p> : null}

      <RoleForm title="Neue Rolle" action={saveRole} groups={groups} />

      <section className="mt-6 space-y-4">
        {roles.map((role) => (
          <RoleForm key={role.key} title={role.name} role={role} action={saveRole} deleteAction={deleteRole} groups={groups} />
        ))}
      </section>

      <section className="mt-8 rounded-md border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">Änderungsprotokoll</h2>
        <div className="mt-4 divide-y divide-border text-sm">{audit.map((entry) => (
          <div key={entry.id} className="grid gap-1 py-2 md:grid-cols-[12rem_1fr_12rem]">
            <code>{entry.action}</code><span>{entry.roleKey ?? entry.targetUserId ?? "–"}</span><time className="text-xs text-muted-foreground">{entry.createdAt.toLocaleString("de-DE")}</time>
          </div>
        ))}</div>
      </section>

      <section className="mt-8 rounded-md border border-border bg-card p-5">
        <h2 className="text-lg font-semibold">Benutzer zuweisen</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead><tr className="border-b text-left text-muted-foreground"><th className="p-2">Benutzer</th><th className="p-2">Rolle</th><th className="p-2">Aktion</th></tr></thead>
            <tbody>{users.map((user) => (
              <tr key={user.id} className="border-b border-border/60">
                <td className="p-2"><div className="font-medium">{user.name}</div><div className="text-xs text-muted-foreground">{user.email}</div></td>
                <td className="p-2">
                  <form action={assignRole} className="flex gap-2">
                    <input type="hidden" name="userId" value={user.id} />
                    <select name="role" defaultValue={user.role ?? "user"} className="h-9 min-w-56 rounded-md border border-input bg-background px-2">
                      {roleOptions.map((role) => <option key={role.key} value={role.key}>{role.name}</option>)}
                    </select>
                    <button className="rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground">Zuweisen</button>
                  </form>
                </td>
                <td className="p-2 font-mono text-xs text-muted-foreground">{user.role ?? "user"}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      </section>
    </main>
  );
}

function RoleForm({ title, role, action, deleteAction, groups }: {
  title: string;
  role?: { key: string; name: string; description: string | null; permissions: string[] };
  action: (formData: FormData) => Promise<void>;
  deleteAction?: (formData: FormData) => Promise<void>;
  groups: Map<string, (typeof ADMIN_PERMISSIONS)[number][]>;
}) {
  const selected = new Set(role?.permissions ?? []);
  return (
    <form action={action} className="mt-6 rounded-md border border-border bg-card p-5">
      <input type="hidden" name="originalKey" value={role?.key ?? ""} />
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">{title}</h2>{role && deleteAction ? <button formAction={deleteAction} name="key" value={role.key} className="text-xs text-destructive underline">Rolle löschen</button> : null}</div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        <label className="grid gap-1 text-sm">Name<input name="name" required defaultValue={role?.name} className="h-9 rounded-md border border-input bg-background px-3" /></label>
        <label className="grid gap-1 text-sm">Technischer Key<input name="key" required defaultValue={role?.key} placeholder="redaktion" className="h-9 rounded-md border border-input bg-background px-3 font-mono" /></label>
        <label className="grid gap-1 text-sm md:col-span-2">Beschreibung<input name="description" defaultValue={role?.description ?? ""} className="h-9 rounded-md border border-input bg-background px-3" /></label>
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[...groups.entries()].map(([group, permissions]) => (
          <fieldset key={group} className="rounded-md border border-border p-3"><legend className="px-1 text-sm font-semibold">{group}</legend>
            <div className="grid gap-2">{permissions.map((permission) => <label key={permission.key} className="flex items-start gap-2 text-sm"><input type="checkbox" name="permissions" value={permission.key} defaultChecked={selected.has(permission.key)} className="mt-1" /><span>{permission.label}<code className="block text-[10px] text-muted-foreground">{permission.key}</code></span></label>)}</div>
          </fieldset>
        ))}
      </div>
      <button className="mt-5 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">Rolle speichern</button>
    </form>
  );
}
