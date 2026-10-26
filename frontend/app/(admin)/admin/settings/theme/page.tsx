import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import SettingsPageHeader from "@/components/admin/settings/settings-page-header";
import { Palette } from "lucide-react";
import ThemeEditor from "@/components/admin/settings/theme-editor";
import { getSiteTheme, saveSiteTheme, type SiteTheme } from "@/lib/theme/site-theme";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "Theme | Admin" };

export default function SettingsThemePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Lade Theme..." animation="spinner" />
        </div>
      }
    >
      <SettingsThemeContent />
    </Suspense>
  );
}

async function SettingsThemeContent() {
  noStore();

  const theme = await getSiteTheme();

  async function handleSaveTheme(next: SiteTheme): Promise<{ error: string | null }> {
    "use server";
    // Eigener Guard: ein Layout guarded keine Server Action.
    await requireAdminAccess();
    const result = await saveSiteTheme(next);
    if (!result.error) {
      const { revalidatePath } = await import("next/cache");
      revalidatePath("/", "layout");
    }
    return result;
  }

  return (
    <main className="mx-auto w-full max-w-5xl space-y-6 px-6 py-10">
      <SettingsPageHeader
        title="Theme"
        description="Farben, Schrift und Abstände für die gesamte Seite. Gilt als unterste Ebene unter allem, was der Page-Builder rendert."
        icon={<Palette className="h-5 w-5" />}
      />

      <ThemeEditor initialTheme={theme} saveTheme={handleSaveTheme} />
    </main>
  );
}
