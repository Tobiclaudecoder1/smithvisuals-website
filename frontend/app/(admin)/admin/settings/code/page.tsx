import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import SettingsPageHeader from "@/components/admin/settings/settings-page-header";
import { Code } from "lucide-react";
import { SiteInjectionSection } from "@/components/admin/settings/code-settings";
import { getSiteInjectionConfig, saveSiteInjectionConfig } from "@/lib/site-injection/injection-store";
import type { SiteInjectionConfig } from "@/lib/site-injection/types";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "Code & CSS | Admin" };

export default function SettingsCodePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Lade Code & CSS..." animation="spinner" />
        </div>
      }
    >
      <SettingsCodeContent />
    </Suspense>
  );
}

async function SettingsCodeContent() {
  noStore();

  const siteInjectionConfig = await getSiteInjectionConfig();

  async function handleSaveSiteInjection(config: SiteInjectionConfig): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    const result = await saveSiteInjectionConfig(config);
    if (!result.error) {
      const { revalidatePath } = await import("next/cache");
      revalidatePath("/", "layout");
    }
    return result;
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 space-y-6">
      <SettingsPageHeader
        title="Code & CSS"
        description="Custom CSS und externe Skripte in die Seite einbinden."
        icon={<Code className="h-5 w-5" />}
      />
      <SiteInjectionSection initialConfig={siteInjectionConfig} saveSiteInjection={handleSaveSiteInjection} />
    </main>
  );
}
