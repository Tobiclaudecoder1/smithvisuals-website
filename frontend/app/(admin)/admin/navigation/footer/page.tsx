import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import NavigationTabs from "@/components/admin/navigation/navigation-tabs";
import SettingsPageHeader from "@/components/admin/settings/settings-page-header";
import { PanelBottom } from "lucide-react";
import { FooterSection } from "@/components/admin/settings/appearance-settings";
import { getFooterConfig, saveFooterConfig } from "@/lib/footer/footer-store";
import type { FooterConfig } from "@/lib/footer/types";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "Footer-Navigation | Admin" };

export default function NavigationFooterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Lade Footer-Einstellungen..." animation="spinner" />
        </div>
      }
    >
      <NavigationFooterContent />
    </Suspense>
  );
}

async function NavigationFooterContent() {
  noStore();

  const footerConfig = await getFooterConfig();

  async function handleSaveFooter(config: FooterConfig): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    const result = await saveFooterConfig(config);
    if (!result.error) {
      const { revalidatePath } = await import("next/cache");
      revalidatePath("/", "layout");
    }
    return result;
  }

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-6 py-10">
      <SettingsPageHeader
        title="Footer"
        description="Menü-Quelle, Texte, Kontaktdaten, Social Links und Credit-Zeile des Footers."
        icon={<PanelBottom className="h-5 w-5" />}
      />

      <NavigationTabs />

      <FooterSection initialConfig={footerConfig} saveFooter={handleSaveFooter} />
    </main>
  );
}
