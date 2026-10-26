import { requireAdminAccess } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import QrCodeEditor, { type QrEditorResult } from "@/components/admin/qr-codes/qr-code-editor";
import { Button } from "@/components/ui/button";
import { getCampaignNames, getQrCodeById, updateQrCode } from "@/lib/qr-codes/repository";
import type { QrCodeCreateInput } from "@/lib/qr-codes/types";
import { resolveSiteUrl } from "@/lib/site-url";
import { BarChart3, QrCode } from "lucide-react";
import { revalidatePath } from "next/cache";
import { unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata = { title: "QR-Code bearbeiten | Admin" };

export default async function EditQrCodePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  noStore();

  // Modul aus -> Route existiert nicht. Kommt zusätzlich zum Admin-Guard.
  if (!(await getModuleConfig()).qrCodes) notFound();

  const { id } = await params;
  const code = await getQrCodeById(id);
  if (!code) notFound();
  const campaignOptions = await getCampaignNames();

  async function updateAction(input: QrCodeCreateInput): Promise<QrEditorResult> {
    "use server";
    await requireAdminAccess();
    try {
      await updateQrCode(id, input);
      revalidatePath("/admin/qr-codes");
      revalidatePath(`/admin/qr-codes/${id}`);
      return { error: null, id };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : "Speichern fehlgeschlagen" };
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <AdminPageHeader
        title={code.title}
        description="QR-Code bearbeiten"
        icon={<QrCode className="h-5 w-5" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "QR-Codes", href: "/admin/qr-codes" },
          { label: "Bearbeiten" },
        ]}
        actions={
          <Button asChild variant="outline">
            <Link href={`/admin/qr-codes/${id}/analytics`}>
              <BarChart3 className="mr-1.5 h-4 w-4" /> Statistik
            </Link>
          </Button>
        }
      />
      <QrCodeEditor
        mode="edit"
        origin={await resolveSiteUrl()}
        initial={code}
        campaignOptions={campaignOptions}
        onSubmit={updateAction}
      />
    </main>
  );
}
