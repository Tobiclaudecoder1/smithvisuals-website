import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import QrBatchClient, { type BatchResult } from "@/components/admin/qr-codes/qr-batch-client";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import { createQrCodesBatch, getCampaignNames } from "@/lib/qr-codes/repository";
import type { QrCodeCreateInput } from "@/lib/qr-codes/types";
import { resolveSiteUrl } from "@/lib/site-url";
import { Layers } from "lucide-react";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";

export const metadata = { title: "QR-Codes Batch | Admin" };

export default async function BatchQrCodePage() {
  const { id: userId } = await requireAdminAccess();

  // Modul aus -> Route existiert nicht. Kommt zusätzlich zum Admin-Guard.
  if (!(await getModuleConfig()).qrCodes) notFound();

  const campaignOptions = await getCampaignNames();

  async function createAction(inputs: QrCodeCreateInput[]): Promise<BatchResult> {
    "use server";
    await requireAdminAccess();
    const result = await createQrCodesBatch(inputs, userId);
    revalidatePath("/admin/qr-codes");
    return result;
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <AdminPageHeader
        title="QR-Codes im Batch erstellen"
        description="Mehrere QR-Codes auf einmal anlegen und gesammelt als PDF-Bogen oder ZIP herunterladen."
        icon={<Layers className="h-5 w-5" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "QR-Codes", href: "/admin/qr-codes" },
          { label: "Batch" },
        ]}
      />
      <QrBatchClient
        origin={await resolveSiteUrl()}
        campaignOptions={campaignOptions}
        createAction={createAction}
      />
    </main>
  );
}
