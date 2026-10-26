import { requireAdminAccess } from "@/lib/admin/require-admin";
import AdminDashboard, {
  type AttentionItem,
  type Kpi,
} from "@/components/admin/admin-dashboard";
import Loading from "@/components/layout/loading";
import { Button } from "@/components/ui/button";
import { buildAnalyticsSummary, type PageViewEventRow } from "@/lib/analytics/summary";
import { revalidateContactRoutes } from "@/lib/contact/cache";
import {
  MENU_SERVICES_TAG,
  revalidateBuilderRoutes,
  revalidateServiceRoutes,
} from "@/lib/page-builder/cache";
import { listAllManagedUsers } from "@/lib/admin/users";
import { and, count, desc, eq, gte } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pages as pagesTable } from "@/lib/db/schema/pages";
import { components as componentsTable } from "@/lib/db/schema/components";
import { contactFormTemplates, contactRequests } from "@/lib/db/schema/contact";
import { pageViewEvents } from "@/lib/db/schema/analytics";
import { appointmentSlots, bookings, services } from "@/lib/db/schema/appointments";
import { blogCategories, blogPosts } from "@/lib/db/schema/blog";
import { reviews, testimonials } from "@/lib/db/schema/testimonials";
import { revalidatePath, revalidateTag, unstable_noStore as noStore } from "next/cache";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";

export const metadata = { title: "Dashboard | Admin" };

type AdminDashboardPageProps = {
  searchParams?: Promise<{
    cacheCleared?: string;
    cacheError?: string;
  }>;
};

// request-time window cutoff; isolated in an awaited helper so the impure
// Date.now() read happens outside render
async function getWindowSince(windowMs: number): Promise<Date> {
  return new Date(Date.now() - windowMs);
}

/** Today as YYYY-MM-DD, kept out of render for the same reason. */
async function getTodayDate(): Promise<string> {
  return new Date().toISOString().slice(0, 10);
}

/**
 * The dashboard is a best-effort overview: one dead widget must not blank the
 * whole page. Failures degrade to null (rendered as "–") and are logged.
 */
async function safe<T>(label: string, query: Promise<T>): Promise<T | null> {
  try {
    return await query;
  } catch (err) {
    console.error(`[admin dashboard] ${label} failed:`, err);
    return null;
  }
}

/** Same isolation trick as getWindowSince: keep the clock read out of render. */
async function getClock(): Promise<{ greeting: string }> {
  const hour = new Date().getHours();
  const greeting =
    hour < 11 ? "Guten Morgen" : hour < 18 ? "Guten Tag" : "Guten Abend";
  return { greeting };
}

export default function AdminDashboardPage(props: AdminDashboardPageProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Dashboard wird geladen …" animation="spinner" />
        </div>
      }
    >
      <AdminDashboardContent {...props} />
    </Suspense>
  );
}

type ComponentStatsRow = {
  id: number;
  render_mode?: string | null;
  is_active?: boolean | null;
};

type PropsStoreRow = {
  target_type: string | null;
  updated_at: string | null;
};

type TicketRow = {
  id: number;
  status: string | null;
};

async function AdminDashboardContent({ searchParams }: AdminDashboardPageProps) {
  noStore();
  await connection();
  const params = searchParams ? await searchParams : undefined;

  async function clearAllCachesAction() {
    "use server";
    await requireAdminAccess();
    try {
      revalidateBuilderRoutes();
      revalidateServiceRoutes();
      revalidateContactRoutes();
      revalidateTag("service-pages", "max");
      revalidateTag(MENU_SERVICES_TAG, "max");
      revalidateTag("builder:scope:default", "max");

      // Ensure non-builder admin areas are also refreshed.
      revalidatePath("/admin");
      revalidatePath("/admin/analytics");
      revalidatePath("/admin/media");
      revalidatePath("/admin/users");
      revalidatePath("/admin/contact");

      // Refresh global trees as final broad invalidation.
      revalidatePath("/admin", "layout");
      revalidatePath("/", "layout");
    } catch (error) {
      const message =
        error instanceof Error && error.message.trim().length > 0
          ? error.message
          : "Cache-Reset fehlgeschlagen";
      redirect(`/admin?cacheError=${encodeURIComponent(message)}`);
    }

    redirect("/admin?cacheCleared=1");
  }

  const since30 = await getWindowSince(1000 * 60 * 60 * 24 * 30);
  const today = await getTodayDate();
  const { greeting } = await getClock();

  const [
    pagesCountRows,
    pagesPublishedCountRows,
    componentRows,
    ticketRows,
    analyticsRows,
    users,
    generalFormRows,
    serviceRows,
    slotRows,
    bookingRows,
    blogRows,
    blogCategoryCountRows,
    testimonialRows,
    reviewRows,
  ] = await Promise.all([
    safe("pages count", db.select({ value: count() }).from(pagesTable)),
    safe(
      "published pages count",
      db
        .select({ value: count() })
        .from(pagesTable)
        .where(eq(pagesTable.status, "published")),
    ),
    safe(
      "components",
      db
        .select({ id: componentsTable.id, is_active: componentsTable.isActive })
        .from(componentsTable),
    ) as Promise<ComponentStatsRow[] | null>,
    safe(
      "contact requests",
      db
        .select({ id: contactRequests.id, status: contactRequests.status })
        .from(contactRequests)
        .limit(5000),
    ) as Promise<TicketRow[] | null>,
    safe(
      "page views",
      db
        .select({
          created_at: pageViewEvents.createdAt,
          path: pageViewEvents.path,
          referrer_host: pageViewEvents.referrerHost,
          utm_source: pageViewEvents.utmSource,
          session_id: pageViewEvents.sessionId,
        })
        .from(pageViewEvents)
        .where(
          and(eq(pageViewEvents.routeGroup, "default"), gte(pageViewEvents.createdAt, since30)),
        )
        .orderBy(desc(pageViewEvents.createdAt))
        .limit(20000),
    ),
    listAllManagedUsers().catch((err) => {
      console.error("[admin dashboard] listAllManagedUsers failed:", err);
      return [];
    }),
    // Is the critical "general" contact form present and switched on?
    safe(
      "general contact form",
      db
        .select({ is_active: contactFormTemplates.isActive })
        .from(contactFormTemplates)
        .where(eq(contactFormTemplates.key, "general"))
        .limit(1),
    ),
    // Termine
    safe(
      "services",
      db.select({ id: services.id, is_active: services.isActive }).from(services),
    ),
    safe(
      "appointment slots",
      db
        .select({ id: appointmentSlots.id, status: appointmentSlots.status })
        .from(appointmentSlots)
        .where(gte(appointmentSlots.slotDate, today)),
    ),
    safe(
      "bookings",
      db.select({ id: bookings.id, status: bookings.status }).from(bookings),
    ),
    // Blog
    safe(
      "blog posts",
      db.select({ id: blogPosts.id, status: blogPosts.status }).from(blogPosts),
    ),
    safe("blog categories count", db.select({ value: count() }).from(blogCategories)),
    // Testimonials & Reviews
    safe(
      "testimonials",
      db.select({ id: testimonials.id, is_active: testimonials.isActive }).from(testimonials),
    ),
    safe(
      "reviews",
      db
        .select({ id: reviews.id, status: reviews.status, rating: reviews.rating })
        .from(reviews),
    ),
  ]);

  const pagesTotal = pagesCountRows?.[0]?.value ?? null;
  const pagesPublished = pagesPublishedCountRows?.[0]?.value ?? null;
  const pagesDraft =
    pagesTotal !== null && pagesPublished !== null
      ? Math.max(0, pagesTotal - pagesPublished)
      : null;

  const componentsTotal = componentRows ? componentRows.length : null;
  const componentsActive = componentRows
    ? componentRows.filter((row) => row.is_active !== false).length
    : null;

  // The legacy component_props table was dropped (props now live on
  // pages/components directly), so this widget has nothing left to count.
  const propsRows: PropsStoreRow[] = [];
  const propsTotal = propsRows.length;
  const lastPropsUpdate: string | null = null;

  const ticketsTotal = ticketRows ? ticketRows.length : null;
  const ticketsOpen = ticketRows
    ? ticketRows.filter((row) => {
        const status = (row.status ?? "").toLowerCase();
        return status !== "closed" && status !== "done" && status !== "resolved";
      }).length
    : null;

  const hasGeneralForm = Boolean(generalFormRows?.length);
  const generalFormActive = generalFormRows?.[0]?.is_active !== false;

  const analytics = buildAnalyticsSummary(
    (analyticsRows ?? []).map((row) => ({
      ...row,
      created_at: row.created_at.toISOString(),
      device_type: null,
      browser: null,
      os: null,
    })) satisfies PageViewEventRow[],
    14,
  );

  const topLogins = [...users]
    .filter((user) => user.lastSignInAt)
    .sort((a, b) => {
      const left = new Date(a.lastSignInAt ?? 0).getTime();
      const right = new Date(b.lastSignInAt ?? 0).getTime();
      return right - left;
    })
    .slice(0, 3)
    .map((entry) => ({
      id: entry.id,
      email: entry.email,
      role: entry.role,
      lastSignInAt: entry.lastSignInAt,
    }));

  // Termine stats
  const termineStats = serviceRows ? {
    servicesTotal: serviceRows.length,
    servicesActive: serviceRows.filter((s) => s.is_active).length,
    slotsUpcoming: slotRows?.filter((s) => s.status === "available").length ?? 0,
    bookingsTotal: bookingRows?.length ?? 0,
    bookingsConfirmed: bookingRows?.filter((b) => b.status === "confirmed").length ?? 0,
    bookingsCancelled: bookingRows?.filter((b) => b.status === "cancelled").length ?? 0,
  } : null;

  // Blog stats
  const blogStats = blogRows ? {
    postsTotal: blogRows.length,
    postsPublished: blogRows.filter((p) => p.status === "published").length,
    categories: blogCategoryCountRows?.[0]?.value ?? 0,
  } : null;

  // Testimonial & Review stats
  const testimonialStats = testimonialRows ? (() => {
    const approved = reviewRows?.filter((r) => r.status === "approved") ?? [];
    const avg = approved.length > 0
      ? Math.round((approved.reduce((s, r) => s + r.rating, 0) / approved.length) * 10) / 10
      : 0;
    return {
      testimonialsTotal: testimonialRows.length,
      testimonialsActive: testimonialRows.filter((t) => t.is_active).length,
      reviewsTotal: reviewRows?.length ?? 0,
      reviewsPending: reviewRows?.filter((r) => r.status === "pending").length ?? 0,
      reviewsApproved: approved.length,
      averageRating: avg,
    };
  })() : null;

  const hasErrors =
    pagesCountRows === null ||
    pagesPublishedCountRows === null ||
    componentRows === null ||
    ticketRows === null ||
    analyticsRows === null;

  const attention: AttentionItem[] = [];

  if (!hasGeneralForm || !generalFormActive) {
    attention.push({
      id: "general-form",
      title: hasGeneralForm
        ? "Das Kontaktformular ist abgeschaltet"
        : "Es gibt kein Kontaktformular",
      hint: "Ohne aktives Formular mit dem Schlüssel „general“ können Besucher auf /contact nichts absenden.",
      href: "/admin/contact/forms",
      actionLabel: "Formulare",
      tone: "warn",
    });
  }

  if (ticketsOpen && ticketsOpen > 0) {
    attention.push({
      id: "tickets",
      title: `${ticketsOpen} ${ticketsOpen === 1 ? "offene Anfrage" : "offene Anfragen"}`,
      hint: "Nachrichten aus dem Kontaktformular, die noch nicht abgeschlossen sind.",
      href: "/admin/contact/tickets",
      actionLabel: "Ansehen",
      tone: "warn",
    });
  }

  if (testimonialStats && testimonialStats.reviewsPending > 0) {
    attention.push({
      id: "reviews",
      title: `${testimonialStats.reviewsPending} ${
        testimonialStats.reviewsPending === 1 ? "Bewertung wartet" : "Bewertungen warten"
      } auf Freigabe`,
      hint: "Bis zur Freigabe sind sie auf der Website nicht sichtbar.",
      href: "/admin/testimonials",
      actionLabel: "Prüfen",
      tone: "info",
    });
  }

  if (blogStats && blogStats.postsTotal - blogStats.postsPublished > 0) {
    const drafts = blogStats.postsTotal - blogStats.postsPublished;
    attention.push({
      id: "drafts",
      title: `${drafts} ${drafts === 1 ? "Blog-Entwurf" : "Blog-Entwürfe"} nicht veröffentlicht`,
      hint: "Entwürfe sind nur im Admin sichtbar.",
      href: "/admin/blog",
      actionLabel: "Blog",
      tone: "info",
    });
  }

  if (pagesDraft !== null && pagesDraft > 0) {
    attention.push({
      id: "page-drafts",
      title: `${pagesDraft} ${pagesDraft === 1 ? "Seite ist" : "Seiten sind"} nicht veröffentlicht`,
      hint: "Nicht veröffentlichte Seiten sind für Besucher nicht erreichbar.",
      href: "/admin/seiten",
      actionLabel: "Seiten",
      tone: "info",
    });
  }

  const kpis: Kpi[] = [
    {
      id: "visitors",
      label: "Besucher",
      value: String(analytics.uniqueSessions),
      detail: `${analytics.totalViews} Seitenaufrufe · 30 Tage`,
      href: "/admin/analytics",
    },
    {
      id: "requests",
      label: "Anfragen",
      value: String(ticketsTotal ?? 0),
      detail: `${ticketsOpen ?? 0} noch offen`,
      href: "/admin/contact/tickets",
    },
    {
      id: "bookings",
      label: "Buchungen",
      value: String(termineStats?.bookingsTotal ?? 0),
      detail: termineStats
        ? `${termineStats.slotsUpcoming} freie Termine`
        : "Modul nicht aktiv",
      href: "/admin/termine/bookings",
    },
    {
      id: "users",
      label: "Benutzer",
      value: String(users.length),
      detail: "Registrierte Konten",
      href: "/admin/users",
    },
  ];

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      {params?.cacheError ? (
        <p className="mb-6 border border-red-500/35 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
          {decodeURIComponent(params.cacheError)}
        </p>
      ) : null}
      {params?.cacheCleared ? (
        <p className="mb-6 border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-700 dark:text-emerald-300">
          Cache erfolgreich geleert.
        </p>
      ) : null}

      <AdminDashboard
        greeting={greeting}
        attention={attention}
        kpis={kpis}
        dailyViews={analytics.daily}
        topRoutes={analytics.topRoutes}
        topReferrers={analytics.topReferrers}
        topLogins={topLogins}
        tech={{
          pagesTotal,
          pagesPublished,
          componentsTotal,
          componentsActive,
          propsTotal,
          lastPropsUpdate,
          hasErrors,
        }}
        techActions={
          <form
            action={clearAllCachesAction}
            className="flex flex-wrap items-center justify-between gap-3 border border-border bg-background/40 px-4 py-3"
          >
            <div>
              <p className="text-sm font-medium">Cache leeren</p>
              <p className="text-xs text-muted-foreground">
                Erzwingt, dass Website und Admin alle Inhalte neu von der Datenbank laden.
                Gefahrlos, dauert einen Moment.
              </p>
            </div>
            <Button type="submit" variant="outline" size="sm">
              Cache leeren
            </Button>
          </form>
        }
      />
    </main>
  );
}
