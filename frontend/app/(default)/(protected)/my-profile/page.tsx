import Loading from "@/components/layout/loading";
import MyProfileTabs from "@/components/pages/profile/my-profile-tabs";
import type { ContactRequestRow } from "@/lib/contact/types";
import { desc, eq, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { contactRequests } from "@/lib/db/schema/contact";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { getUserProfile } from "@/lib/profile/repository";
import { ticketClaimEmail } from "@/lib/contact/utils";
import { Suspense } from "react";

function dedupeContactRequests(rows: ContactRequestRow[]) {
  const map = new Map<string, ContactRequestRow>();

  rows.forEach((row) => {
    const existing = map.get(row.request_id);
    if (!existing) {
      map.set(row.request_id, row);
      return;
    }

    if (new Date(row.last_message_at) > new Date(existing.last_message_at)) {
      map.set(row.request_id, row);
    }
  });

  return [...map.values()].sort(
    (a, b) =>
      new Date(b.last_message_at).getTime() - new Date(a.last_message_at).getTime(),
  );
}

export default async function MyProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ claim?: string }>;
}) {
  const { claim } = await searchParams;

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loading label="Lade Profil..." animation="spinner" />
        </div>
      }
    >
      <MyProfileContent claim={claim} />
    </Suspense>
  );
}

async function MyProfileContent({ claim }: { claim?: string }) {
  const user = await getCurrentUser();

  if (!user) {
    return null;
  }

  // Own profile only — the WHERE is the session's user id (was RLS).
  const profile = await getUserProfile(user.id);

  // Verified addresses only — see ticketClaimEmail().
  const userEmail = ticketClaimEmail(user);

  // Own tickets only: owned by the session user id (was RLS
  // contact_requests_owner_read) OR addressed to the session's *verified* email,
  // which is how a ticket opened before signup gets claimed.
  const ownRows = await db
    .select()
    .from(contactRequests)
    .where(
      userEmail
        ? or(
            eq(contactRequests.userId, user.id),
            sql`lower(${contactRequests.customerEmail}) = ${userEmail}`,
          )
        : eq(contactRequests.userId, user.id),
    )
    .orderBy(desc(contactRequests.lastMessageAt))
    .limit(100);

  const mergedContactRequests = dedupeContactRequests(
    ownRows.map(
      (r): ContactRequestRow => ({
        id: r.id,
        request_id: r.requestId,
        form_template_id: r.formTemplateId,
        form_key: r.formKey,
        user_id: r.userId,
        customer_name: r.customerName,
        customer_email: r.customerEmail,
        subject: r.subject,
        status: r.status as ContactRequestRow["status"],
        payload: r.payload as Record<string, unknown>,
        last_message_at: r.lastMessageAt.toISOString(),
        created_at: r.createdAt.toISOString(),
        updated_at: r.updatedAt.toISOString(),
        closed_at: r.closedAt?.toISOString() ?? null,
      }),
    ),
  );

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-10 md:px-6 md:py-14">
      <section className="mb-6 rounded-2xl border border-border bg-card p-6">
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">
          Protected
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight md:text-4xl">
          Mein Profil
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Hier findest du deine Profildaten und Kontaktanfragen.
        </p>
      </section>

      {/* A failed claim must say so — a silent redirect to an unchanged list
          is exactly the "silent empty result" this area keeps producing. */}
      {claim === "denied" ? (
        <p className="mb-6 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-foreground">
          Die Anfrage konnte deinem Konto nicht zugeordnet werden. Der Link ist
          ungültig, gehört zu einer anderen E-Mail-Adresse oder die Anfrage ist
          bereits einem Konto zugeordnet.
        </p>
      ) : null}
      {claim === "ok" ? (
        <p className="mb-6 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm text-foreground">
          Die Anfrage wurde deinem Konto zugeordnet.
        </p>
      ) : null}

      <MyProfileTabs
        userEmail={user.email ?? null}
        profile={profile}
        contactRequests={mergedContactRequests}
      />
    </section>
  );
}
