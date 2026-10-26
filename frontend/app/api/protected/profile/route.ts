import {
  USER_PROFILE_GENDER_OPTIONS,
  type UserProfileInput,
} from "@/lib/profile/types";
import { getUserProfile, upsertUserProfile } from "@/lib/profile/repository";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { NextResponse } from "next/server";

const ALLOWED_GENDERS = new Set(USER_PROFILE_GENDER_OPTIONS.map((entry) => entry.value));

function trimText(value: unknown, max = 500) {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  if (!normalized) {
    return null;
  }

  return normalized.slice(0, max);
}

function parseBirthdate(value: unknown) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    return null;
  }

  return normalized;
}

function sanitizeProfileInput(input: Record<string, unknown>): UserProfileInput {
  const genderRaw = trimText(input.gender, 30);

  return {
    full_name: trimText(input.full_name, 120),
    gender:
      genderRaw && ALLOWED_GENDERS.has(genderRaw as (typeof USER_PROFILE_GENDER_OPTIONS)[number]["value"])
        ? (genderRaw as UserProfileInput["gender"])
        : null,
    birthdate: parseBirthdate(input.birthdate),
    phone: trimText(input.phone, 50),
    city: trimText(input.city, 80),
    country: trimText(input.country, 80),
    occupation: trimText(input.occupation, 120),
    notes: trimText(input.notes, 4000),
  };
}

export async function GET() {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Ownership: the WHERE is the session's own user id — RLS used to do this.
    return NextResponse.json({ ok: true, profile: await getUserProfile(user.id) });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  const user = await getCurrentUser();

  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    profile?: Record<string, unknown>;
  };

  const payload = sanitizeProfileInput(body.profile ?? {});

  try {
    // user.id comes from the session, never from the body — that is the
    // ownership check that replaced the old row-level policy.
    const profile = await upsertUserProfile(user.id, payload);
    if (!profile) {
      return NextResponse.json(
        { ok: false, error: "Profile could not be saved." },
        { status: 500 },
      );
    }
    return NextResponse.json({ ok: true, profile });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    );
  }
}
