import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import SettingsPageHeader from "@/components/admin/settings/settings-page-header";
import { Plug } from "lucide-react";
import { AiSection, PdfBrandSection, StripeSection } from "@/components/admin/settings/integrations-settings";
import { getAiConfig, saveAiConfig, type AiConfig } from "@/lib/ai/ai-helper";
import { getPdfBrandConfig, savePdfBrandConfig, type PdfBrandConfig } from "@/lib/pdf/config";
import { getStripeConfig, saveStripeConfig } from "@/lib/payments/stripe-store";
import type { StripeConfig } from "@/lib/payments/types";
import { getApiConfig, saveApiConfig, type ApiConfig } from "@/lib/settings/api-config";
import ApiSettingsSection from "@/components/admin/settings/api-settings-section";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "Integrationen | Admin" };

export default function SettingsIntegrationsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Lade Integrationen..." animation="spinner" />
        </div>
      }
    >
      <SettingsIntegrationsContent />
    </Suspense>
  );
}

async function SettingsIntegrationsContent() {
  noStore();

  const [aiConfig, pdfBrand, stripeConfig, apiConfig] = await Promise.all([
    getAiConfig(),
    getPdfBrandConfig(),
    getStripeConfig(),
    getApiConfig(),
  ]);

  async function handleSaveAi(config: AiConfig): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return saveAiConfig(config);
  }

  async function handleSavePdfBrand(config: PdfBrandConfig): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return savePdfBrandConfig(config);
  }

  async function handleSaveStripe(config: StripeConfig): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return saveStripeConfig(config);
  }

  async function handleSaveApiConfig(config: ApiConfig): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return saveApiConfig(config);
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 space-y-6">
      <SettingsPageHeader
        title="Integrationen"
        description="KI-Assistent, PDF-Branding, Stripe-Zahlungen und API-Schnittstelle konfigurieren."
        icon={<Plug className="h-5 w-5" />}
      />
      <AiSection initialConfig={aiConfig} saveAi={handleSaveAi} />
      <PdfBrandSection initialConfig={pdfBrand} savePdfBrand={handleSavePdfBrand} />
      <StripeSection initialConfig={stripeConfig} saveStripe={handleSaveStripe} />
      <ApiSettingsSection initialConfig={apiConfig} saveApiConfig={handleSaveApiConfig} />
    </main>
  );
}
