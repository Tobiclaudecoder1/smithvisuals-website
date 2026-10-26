import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import QrAnalyticsDashboard from "@/components/admin/qr-codes/qr-analytics-dashboard";
import Loading from "@/components/layout/loading";
import { getAllScans, getQrCodes } from "@/lib/qr-codes/repository";
import { BarChart3 } from "lucide-react";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { getModuleConfig } from "@/lib/modules/module-store";

export const metadata = { title: "QR-Statistik (gesamt) | Admin" };

export default async function GlobalQrAnalyticsPage() {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).qrCodes) notFound();

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <AdminPageHeader
        title="QR-Statistik (gesamt)"
        description="Scans über alle QR-Codes hinweg."
        icon={<BarChart3 className="h-5 w-5" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "QR-Codes", href: "/admin/qr-codes" },
          { label: "Gesamt-Statistik" },
        ]}
      />
      <Suspense fallback={<Loading label="Statistik wird geladen…" animation="spinner" />}>
        <GlobalAnalyticsContent />
      </Suspense>
    </main>
  );
}

async function GlobalAnalyticsContent() {
  noStore();
  await connection();

  const [scans, codes] = await Promise.all([getAllScans(), getQrCodes()]);
  const codeTitles: Record<string, string> = {};
  const codeCampaigns: Record<string, string | null> = {};
  for (const c of codes) {
    codeTitles[c.id] = c.title;
    codeCampaigns[c.id] = c.campaign;
  }

  return (
    <QrAnalyticsDashboard
      scans={scans}
      codeTitles={codeTitles}
      codeCampaigns={codeCampaigns}
      scope="global"
    />
  );
}
