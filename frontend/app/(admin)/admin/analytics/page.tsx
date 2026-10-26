import { requireAdminAccess } from "@/lib/admin/require-admin";
import AnalyticsDashboard from "@/components/admin/analytics/analytics-dashboard";
import Loading from "@/components/layout/loading";
import type { PageViewEventRow } from "@/lib/analytics/summary";
import { db } from "@/lib/db/client";
import { pageViewEvents } from "@/lib/db/schema";
import { and, desc, eq, gte } from "drizzle-orm";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getModuleConfig } from "@/lib/modules/module-store";

export const metadata = { title: "Analyse | Admin" };

async function resetAnalytics() {
  "use server";
  await requireAdminAccess();
  try {
    await db.delete(pageViewEvents);
    return { success: true };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : "Reset failed" };
  }
}

// request-time window cutoff; isolated in an awaited helper so the impure
// Date.now() read happens outside render
async function getWindowSince(windowMs: number): Promise<Date> {
  return new Date(Date.now() - windowMs);
}

export default async function AdminAnalyticsPage() {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).analytics) notFound();

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Analyse wird geladen…" animation="spinner" />
        </div>
      }
    >
      <AdminAnalyticsContent />
    </Suspense>
  );
}

async function AdminAnalyticsContent() {
  noStore();
  await connection();

  const since = await getWindowSince(1000 * 60 * 60 * 24 * 90);

  let events: PageViewEventRow[] = [];
  let relationMissing = false;
  try {
    const rows = await db
      .select({
        createdAt: pageViewEvents.createdAt,
        path: pageViewEvents.path,
        referrerHost: pageViewEvents.referrerHost,
        utmSource: pageViewEvents.utmSource,
        sessionId: pageViewEvents.sessionId,
        deviceType: pageViewEvents.deviceType,
        browser: pageViewEvents.browser,
        os: pageViewEvents.os,
      })
      .from(pageViewEvents)
      .where(
        and(eq(pageViewEvents.routeGroup, "default"), gte(pageViewEvents.createdAt, since)),
      )
      .orderBy(desc(pageViewEvents.createdAt))
      .limit(100000);

    events = rows.map((r) => ({
      created_at: r.createdAt.toISOString(),
      path: r.path,
      referrer_host: r.referrerHost,
      utm_source: r.utmSource,
      session_id: r.sessionId,
      device_type: r.deviceType,
      browser: r.browser,
      os: r.os,
    }));
  } catch (error) {
    // Postgres 42P01 = undefined_table — the dashboard renders a "run the
    // migrations" hint instead of blowing up.
    relationMissing =
      typeof error === "object" && error !== null && "code" in error && error.code === "42P01";
    if (!relationMissing) throw error;
  }

  return (
    <AnalyticsDashboard
      events={events}
      relationMissing={relationMissing}
      resetAction={resetAnalytics}
    />
  );
}
