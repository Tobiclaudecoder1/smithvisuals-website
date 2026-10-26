"use client";

import ProfileForm from "@/components/pages/profile/profile-form";
import { CONTACT_STATUS_LABELS, type ContactRequestRow } from "@/lib/contact/types";
import type { UserProfileRow } from "@/lib/profile/types";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useMemo, useState } from "react";

type TabKey = "overview" | "profile" | "contact";

type MyProfileTabsProps = {
  userEmail: string | null;
  profile: UserProfileRow | null;
  contactRequests: ContactRequestRow[];
};

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return new Intl.DateTimeFormat("de-DE", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function MyProfileTabs({
  userEmail,
  profile,
  contactRequests,
}: MyProfileTabsProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("overview");

  const openContactCount = useMemo(
    () =>
      contactRequests.filter(
        (request) => request.status !== "closed",
      ).length,
    [contactRequests],
  );

  return (
    <div className="space-y-6">
      <div className="inline-flex rounded-xl border border-border bg-card p-1">
        {[
          { key: "overview", label: "Übersicht" },
          { key: "profile", label: "Profil" },
          { key: "contact", label: "Meine Contact Tickets" },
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

      {activeTab === "overview" ? (
        <section className="grid gap-4 md:grid-cols-2">
          <article className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Account
            </p>
            <p className="mt-2 text-sm font-medium">{userEmail ?? "Kein E-Mail Wert"}</p>
          </article>
          <article className="rounded-xl border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
              Contact Tickets
            </p>
            <p className="mt-2 text-3xl font-semibold">{contactRequests.length}</p>
            <p className="text-xs text-muted-foreground">{openContactCount} offen</p>
          </article>
        </section>
      ) : null}

      {activeTab === "profile" ? (
        <ProfileForm initialProfile={profile} userEmail={userEmail} />
      ) : null}

      {activeTab === "contact" ? (
        <section className="space-y-3">
          {contactRequests.length === 0 ? (
            <div className="rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
              Du hast noch keine Contact-Tickets eingereicht.
              <div className="mt-3">
                <Link href="/contact" className="underline">
                  Erstes Formular ausfüllen
                </Link>
              </div>
            </div>
          ) : (
            contactRequests.map((request) => (
              <article
                key={request.id}
                className="rounded-xl border border-border bg-card p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">
                      {request.subject?.trim() || request.form_key}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Ticket: <span className="font-mono">{request.request_id}</span>
                    </p>
                  </div>
                  <span className="rounded-full bg-secondary px-2 py-1 text-xs">
                    {CONTACT_STATUS_LABELS[request.status] ?? request.status}
                  </span>
                </div>

                <div className="mt-3 grid gap-2 text-xs text-muted-foreground md:grid-cols-3">
                  <p>
                    Form Key:{" "}
                    <span className="font-medium text-foreground">{request.form_key}</span>
                  </p>
                  <p>
                    Erstellt:{" "}
                    <span className="font-medium text-foreground">
                      {formatDate(request.created_at)}
                    </span>
                  </p>
                  <p>
                    Letzte Aktivität:{" "}
                    <span className="font-medium text-foreground">
                      {formatDate(request.last_message_at)}
                    </span>
                  </p>
                </div>

                <div className="mt-3">
                  <Link
                    href={`/contact?id=${request.request_id}`}
                    className="inline-flex rounded-md border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent"
                  >
                    Verlauf öffnen
                  </Link>
                </div>
              </article>
            ))
          )}
        </section>
      ) : null}
    </div>
  );
}
