"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  USER_PROFILE_GENDER_OPTIONS,
  type UserProfileInput,
  type UserProfileRow,
} from "@/lib/profile/types";
import { useMemo, useState } from "react";

type ProfileFormProps = {
  initialProfile: UserProfileRow | null;
  userEmail: string | null;
};

function toInputState(profile: UserProfileRow | null): UserProfileInput {
  return {
    full_name: profile?.full_name ?? "",
    gender: profile?.gender ?? null,
    birthdate: profile?.birthdate ?? null,
    phone: profile?.phone ?? "",
    city: profile?.city ?? "",
    country: profile?.country ?? "",
    occupation: profile?.occupation ?? "",
    notes: profile?.notes ?? "",
  };
}

export default function ProfileForm({ initialProfile, userEmail }: ProfileFormProps) {
  const [form, setForm] = useState<UserProfileInput>(() => toInputState(initialProfile));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const hasProfileData = useMemo(
    () =>
      Boolean(
        form.full_name ||
          form.birthdate ||
          form.phone ||
          form.city ||
          form.occupation ||
          form.notes,
      ),
    [form],
  );

  function updateField<K extends keyof UserProfileInput>(key: K, value: UserProfileInput[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/protected/profile", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ profile: form }),
      });

      const body = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };

      if (!response.ok || !body.ok) {
        throw new Error(body.error ?? "Profil konnte nicht gespeichert werden.");
      }

      setSuccess("Profil gespeichert.");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Profil konnte nicht gespeichert werden.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={onSubmit}>
      <section className="rounded-xl border border-border bg-card p-4 md:p-5">
        <h3 className="text-lg font-medium">Allgemeine Infos</h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Angaben zu deiner Person. Nur du und Administratoren sehen sie.
        </p>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="profile-full-name">Name</Label>
            <Input
              id="profile-full-name"
              value={form.full_name ?? ""}
              onChange={(event) => updateField("full_name", event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-email">E-Mail</Label>
            <Input id="profile-email" value={userEmail ?? ""} disabled />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-gender">Geschlecht</Label>
            <select
              id="profile-gender"
              value={form.gender ?? ""}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
              onChange={(event) =>
                updateField(
                  "gender",
                  (event.target.value || null) as UserProfileInput["gender"],
                )
              }
            >
              <option value="">Bitte wählen</option>
              {USER_PROFILE_GENDER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-birthdate">Geburtsdatum</Label>
            <Input
              id="profile-birthdate"
              type="date"
              value={form.birthdate ?? ""}
              onChange={(event) =>
                updateField("birthdate", event.target.value || null)
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-phone">Telefon</Label>
            <Input
              id="profile-phone"
              value={form.phone ?? ""}
              onChange={(event) => updateField("phone", event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-occupation">Beruf</Label>
            <Input
              id="profile-occupation"
              value={form.occupation ?? ""}
              onChange={(event) => updateField("occupation", event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-city">Stadt</Label>
            <Input
              id="profile-city"
              value={form.city ?? ""}
              onChange={(event) => updateField("city", event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="profile-country">Land</Label>
            <Input
              id="profile-country"
              value={form.country ?? ""}
              onChange={(event) => updateField("country", event.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 md:p-5">
        <h3 className="text-lg font-medium">Notizen</h3>
        <div className="mt-4 space-y-1.5">
          <Label htmlFor="profile-notes">Weitere Notizen</Label>
          <textarea
            id="profile-notes"
            className="min-h-[88px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={form.notes ?? ""}
            onChange={(event) => updateField("notes", event.target.value)}
          />
        </div>
      </section>

      {error ? <p className="text-sm text-red-500">{error}</p> : null}
      {success ? (
        <p className="text-sm text-emerald-600 dark:text-emerald-400">{success}</p>
      ) : null}

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Speichert..." : "Profil speichern"}
        </Button>
        {!hasProfileData ? (
          <p className="text-xs text-muted-foreground">
            Noch keine Profildaten hinterlegt.
          </p>
        ) : null}
      </div>
    </form>
  );
}
