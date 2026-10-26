"use client";

import type { UserProfileRow } from "@/lib/profile/types";
import { cn } from "@/lib/utils";
import { useState } from "react";

type UserDetailTabsProps = {
  user: {
    id: string;
    email: string;
    role: string;
    createdAt: string | null;
    lastSignInAt: string | null;
  };
  profile: UserProfileRow | null;
};

type TabKey = "account" | "profile";

function formatDate(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function valueOrDash(value: string | number | null | undefined) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }
  return String(value);
}

export default function UserDetailTabs({
  user,
  profile,
}: UserDetailTabsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("account");

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-md border border-border bg-card p-1">
        {[
          { key: "account", label: "Account" },
          { key: "profile", label: "Profil" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as TabKey)}
            className={cn(
              "rounded-lg px-4 py-2 text-sm font-medium transition",
              activeTab === tab.key
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "account" ? (
        <section className="grid gap-4 md:grid-cols-4">
          <article className="rounded-md border border-border bg-card p-4 md:col-span-2">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">E-Mail</p>
            <p className="mt-2 break-all text-sm font-medium">{user.email}</p>
            <p className="mt-3 text-xs text-muted-foreground">ID: {user.id}</p>
          </article>
          <article className="rounded-md border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Rolle</p>
            <p className="mt-2 text-2xl font-semibold">{user.role}</p>
          </article>
          <article className="rounded-md border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Erstellt</p>
            <p className="mt-2 text-sm">{formatDate(user.createdAt)}</p>
          </article>
          <article className="rounded-md border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Letzter Login
            </p>
            <p className="mt-2 text-sm">{formatDate(user.lastSignInAt)}</p>
          </article>
        </section>
      ) : null}

      {activeTab === "profile" ? (
        <section className="rounded-md border border-border bg-card p-5">
          {!profile ? (
            <p className="text-sm text-muted-foreground">
              Keine Profildaten vorhanden.
            </p>
          ) : (
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  Name
                </p>
                <p className="mt-1 text-sm">{valueOrDash(profile.full_name)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  Geschlecht
                </p>
                <p className="mt-1 text-sm">{valueOrDash(profile.gender)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  Geburtsdatum
                </p>
                <p className="mt-1 text-sm">{valueOrDash(profile.birthdate)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  Beruf
                </p>
                <p className="mt-1 text-sm">{valueOrDash(profile.occupation)}</p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  Stadt / Land
                </p>
                <p className="mt-1 text-sm">
                  {[profile.city, profile.country].filter(Boolean).join(", ") || "-"}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  Telefon
                </p>
                <p className="mt-1 text-sm">{valueOrDash(profile.phone)}</p>
              </div>
              <div className="md:col-span-3">
                <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  Notizen
                </p>
                <p className="mt-1 whitespace-pre-wrap text-sm">
                  {valueOrDash(profile.notes)}
                </p>
              </div>
            </div>
          )}
        </section>
      ) : null}

    </div>
  );
}
