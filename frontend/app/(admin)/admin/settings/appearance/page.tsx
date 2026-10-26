import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import SettingsPageHeader from "@/components/admin/settings/settings-page-header";
import { Cookie } from "lucide-react";
import { CookieBannerSection } from "@/components/admin/settings/appearance-settings";
import { getCookieBannerConfig, saveCookieBannerConfig } from "@/lib/cookies/cookie-store";
import type { CookieBannerConfig } from "@/lib/cookies/types";
import { unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

export const metadata = { title: "Cookie-Banner | Admin" };

export default function SettingsAppearancePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Lade Cookie-Banner..." animation="spinner" />
        </div>
      }
    >
      <SettingsAppearanceContent />
    </Suspense>
  );
}

async function SettingsAppearanceContent() {
  noStore();

  const cookieBannerConfig = await getCookieBannerConfig();

  async function handleSaveCookieBanner(
    config: CookieBannerConfig,
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    const result = await saveCookieBannerConfig(config);
    if (!result.error) {
      const { revalidatePath } = await import("next/cache");
      revalidatePath("/", "layout");
    }
    return result;
  }

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-6 py-10">
      <SettingsPageHeader
        title="Cookie-Banner"
        description="Consent-Banner für die öffentlichen Seiten konfigurieren."
        icon={<Cookie className="h-5 w-5" />}
      />

      <p className="rounded-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        Info-Leiste, Navbar-Logo und Footer sind nach{" "}
        <Link href="/admin/navigation" className="underline underline-offset-2">
          Navigation
        </Link>{" "}
        umgezogen.
      </p>

      <CookieBannerSection
        initialConfig={cookieBannerConfig}
        saveCookieBanner={handleSaveCookieBanner}
      />
    </main>
  );
}
