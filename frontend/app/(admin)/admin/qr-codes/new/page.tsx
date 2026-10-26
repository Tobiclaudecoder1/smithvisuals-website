import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import QrCodeEditor, { type QrEditorResult } from "@/components/admin/qr-codes/qr-code-editor";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import { createQrCode, getCampaignNames } from "@/lib/qr-codes/repository";
import type { QrCodeCreateInput } from "@/lib/qr-codes/types";
import { resolveSiteUrl } from "@/lib/site-url";
import { QrCode } from "lucide-react";
import { revalidatePath } from "next/cache";
import { notFound } from "next/navigation";

export const metadata = { title: "Neuer QR-Code | Admin" };

export default async function NewQrCodePage() {
  const { id: userId } = await requireAdminAccess();

  // Modul aus -> Route existiert nicht. Kommt zusätzlich zum Admin-Guard.
  if (!(await getModuleConfig()).qrCodes) notFound();

  const campaignOptions = await getCampaignNames();

  async function createAction(input: QrCodeCreateInput): Promise<QrEditorResult> {
    "use server";
    await requireAdminAccess();
    try {
      const created = await createQrCode(input, userId);
      revalidatePath("/admin/qr-codes");
      return { error: null, id: created.id };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : "Erstellen fehlgeschlagen" };
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <AdminPageHeader
        title="Neuer QR-Code"
        icon={<QrCode className="h-5 w-5" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "QR-Codes", href: "/admin/qr-codes" },
          { label: "Neu" },
        ]}
      />
      <QrCodeEditor
        mode="create"
        origin={await resolveSiteUrl()}
        campaignOptions={campaignOptions}
        onSubmit={createAction}
      />
    </main>
  );
}
