// Drizzle access for user_profiles. Ported ahead of Phase D because the RLS
// policy that used to enforce `user_id = auth.uid()` is gone with Supabase —
// ownership is now the caller's job, and every function here takes the userId
// explicitly so there is no way to read/write someone else's row by accident.
import { db } from "@/lib/db/client";
import { userProfiles } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import type { UserProfileInput, UserProfileRow } from "./types";

type Row = typeof userProfiles.$inferSelect;

export function toProfileRow(row: Row | null | undefined): UserProfileRow | null {
  if (!row) return null;
  return {
    id: row.id,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
    user_id: row.userId,
    full_name: row.fullName,
    gender: row.gender as UserProfileRow["gender"],
    birthdate: row.birthdate,
    phone: row.phone,
    city: row.city,
    country: row.country,
    occupation: row.occupation,
    notes: row.notes,
  };
}

function toColumns(input: UserProfileInput) {
  return {
    fullName: input.full_name,
    gender: input.gender,
    birthdate: input.birthdate,
    phone: input.phone,
    city: input.city,
    country: input.country,
    occupation: input.occupation,
    notes: input.notes,
  };
}

export async function getUserProfile(userId: string): Promise<UserProfileRow | null> {
  const [row] = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);
  return toProfileRow(row);
}

/**
 * Insert-or-update the caller's own profile. `userId` comes from the session,
 * never from the request body — that is the ownership check.
 *
 * Read-then-write instead of ON CONFLICT because user_profiles.user_id
 * has no UNIQUE constraint (verified against the legacy schema — the old
 * supabase `onConflict: "user_id"` was relying on one that never existed).
 * Racy only against a user double-submitting their own profile.
 */
export async function upsertUserProfile(
  userId: string,
  input: UserProfileInput,
): Promise<UserProfileRow | null> {
  const columns = toColumns(input);

  const [existing] = await db
    .select({ id: userProfiles.id })
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);

  const [row] = existing
    ? await db
        .update(userProfiles)
        .set({ ...columns, updatedAt: new Date() })
        .where(eq(userProfiles.userId, userId))
        .returning()
    : await db
        .insert(userProfiles)
        .values({ userId, ...columns })
        .returning();

  return toProfileRow(row);
}
