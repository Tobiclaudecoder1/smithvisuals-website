import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";
import type { UserWithRole } from "better-auth/plugins/admin";
import { extractUserRole } from "./require-admin";

export type ManagedUser = {
  id: string;
  email: string;
  createdAt: string | null;
  /** better-auth has no last-sign-in column — always null. */
  lastSignInAt: string | null;
  role: string;
  raw: UserWithRole;
};

function normalizeManagedRole(value: unknown): string {
  if (typeof value !== "string") {
    return "user";
  }

  const normalized = value.trim().toLowerCase();
  return normalized || "user";
}

export function getManagedUserRole(user: { role?: unknown }): string {
  return normalizeManagedRole(extractUserRole(user));
}

function toManagedUser(user: UserWithRole): ManagedUser {
  return {
    id: user.id,
    email: user.email ?? "-",
    createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : null,
    lastSignInAt: null,
    role: getManagedUserRole(user),
    raw: user,
  };
}

/** Requires an admin session — the admin plugin enforces that server-side. */
export async function listAllManagedUsers(): Promise<ManagedUser[]> {
  // One page of 500. Add offset paging when a deployment actually
  // has more users than that.
  const { users } = await auth.api.listUsers({
    headers: await headers(),
    query: { limit: 500, sortBy: "createdAt", sortDirection: "desc" },
  });

  return (users as UserWithRole[]).map(toManagedUser);
}

/** Requires an admin session. Returns null when the id does not exist. */
export async function getManagedUser(id: string): Promise<ManagedUser | null> {
  const user = (await auth.api.getUser({
    headers: await headers(),
    query: { id },
  })) as UserWithRole | null;

  return user ? toManagedUser(user) : null;
}
