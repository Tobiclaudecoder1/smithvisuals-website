import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import QrAnalyticsDashboard from "@/components/admin/qr-codes/qr-analytics-dashboard";
import { Button } from "@/components/ui/button";
import Loading from "@/components/layout/loading";
import { getQrCodeById, getScansForCode } from "@/lib/qr-codes/repository";
import { BarChart3, Pencil } from "lucide-react";
import { unstable_noStore as noStore } from "next/cache";
import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getModuleConfig } from "@/lib/modules/module-store";

export const metadata = { title: "QR-Statistik | Admin" };

export default async function QrCodeAnalyticsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).qrCodes) notFound();

  const { id } = await params;
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <Suspense fallback={<Loading label="Statistik wird geladen…" animation="spinner" />}>
        <SingleAnalyticsContent id={id} />
      </Suspense>
    </main>
  );
}

async function SingleAnalyticsContent({ id }: { id: string }) {
  noStore();
  await connection();

  const code = await getQrCodeById(id);
  if (!code) notFound();
  const scans = await getScansForCode(id);

  return (
    <>
      <AdminPageHeader
        title={`Statistik: ${code.title}`}
        description={`/q/${code.slug}`}
        icon={<BarChart3 className="h-5 w-5" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "QR-Codes", href: "/admin/qr-codes" },
          { label: "Statistik" },
        ]}
        actions={
          <Button asChild variant="outline">
            <Link href={`/admin/qr-codes/${id}`}>
              <Pencil className="mr-1.5 h-4 w-4" /> Bearbeiten
            </Link>
          </Button>
        }
      />
      <QrAnalyticsDashboard scans={scans} scope="single" />
    </>
  );
}
