import { requireAdminAccess } from "@/lib/admin/require-admin";
import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import QrCodesListClient from "@/components/admin/qr-codes/qr-codes-list-client";
import Loading from "@/components/layout/loading";
import { deleteQrCode, getQrCodesWithStats, updateQrCode } from "@/lib/qr-codes/repository";
import { resolveSiteUrl } from "@/lib/site-url";
import { BarChart3, QrCode } from "lucide-react";
import { revalidatePath } from "next/cache";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { getModuleConfig } from "@/lib/modules/module-store";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";

export const metadata = { title: "QR-Codes | Admin" };

export default async function AdminQrCodesPage() {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).qrCodes) notFound();

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <AdminPageHeader
        title="QR-Code Generator"
        description="Dynamische, jederzeit editierbare QR-Codes mit Scan-Statistik."
        icon={<QrCode className="h-5 w-5" />}
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "QR-Codes" }]}
        actions={
          <Button asChild variant="outline">
            <Link href="/admin/qr-codes/analytics">
              <BarChart3 className="mr-1.5 h-4 w-4" /> Gesamt-Statistik
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<Loading label="QR-Codes werden geladen…" animation="spinner" />}>
        <QrCodesContent />
      </Suspense>
    </main>
  );
}

async function QrCodesContent() {
  noStore();
  await connection();

  const codes = await getQrCodesWithStats();

  async function deleteAction(id: string): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      await deleteQrCode(id);
      revalidatePath("/admin/qr-codes");
      return { error: null };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : "Löschen fehlgeschlagen" };
    }
  }

  async function toggleAction(id: string, isActive: boolean): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      await updateQrCode(id, { is_active: isActive });
      revalidatePath("/admin/qr-codes");
      return { error: null };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : "Aktualisierung fehlgeschlagen" };
    }
  }

  return (
    <QrCodesListClient
      codes={codes}
      origin={await resolveSiteUrl()}
      deleteAction={deleteAction}
      toggleAction={toggleAction}
    />
  );
}
