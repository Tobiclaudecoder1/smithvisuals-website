import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import NavigationTabs from "@/components/admin/navigation/navigation-tabs";
import SettingsPageHeader from "@/components/admin/settings/settings-page-header";
import { Menu } from "lucide-react";
import { NavbarSection, InfoRailSection } from "@/components/admin/settings/appearance-settings";
import { getNavbarConfig, saveNavbarConfig } from "@/lib/navbar/navbar-store";
import type { NavbarConfig } from "@/lib/navbar/types";
import { getInfoRailConfig, saveInfoRailConfig } from "@/lib/header/info-rail-store";
import type { InfoRailConfig } from "@/lib/header/types";
import { unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

export const metadata = { title: "Navbar | Admin" };

export default function NavigationNavbarPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Lade Navbar-Einstellungen..." animation="spinner" />
        </div>
      }
    >
      <NavigationNavbarContent />
    </Suspense>
  );
}

async function NavigationNavbarContent() {
  noStore();

  const [navbarConfig, infoRailConfig] = await Promise.all([
    getNavbarConfig(),
    getInfoRailConfig(),
  ]);

  async function handleSaveNavbar(config: NavbarConfig): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    const result = await saveNavbarConfig(config);
    if (!result.error) {
      const { revalidatePath } = await import("next/cache");
      revalidatePath("/", "layout");
    }
    return result;
  }

  async function handleSaveInfoRail(config: InfoRailConfig): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    const result = await saveInfoRailConfig(config);
    if (!result.error) {
      const { revalidatePath } = await import("next/cache");
      revalidatePath("/", "layout");
    }
    return result;
  }

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-6 py-10">
      <SettingsPageHeader
        title="Navbar"
        description="Info-Leiste und Header-Logo. Die Menüeinträge selbst liegen unter Menüpunkte."
        icon={<Menu className="h-5 w-5" />}
      />

      <NavigationTabs />

      <p className="rounded-md border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        Menü-Positionen der Navbar:{" "}
        <span className="font-medium text-foreground">Navbar (Startseite)</span> und{" "}
        <span className="font-medium text-foreground">Navbar (Unterseiten)</span> — Einträge
        dafür pflegst du unter{" "}
        <Link href="/admin/navigation" className="underline underline-offset-2">
          Menüpunkte
        </Link>
        .
      </p>

      <InfoRailSection initialConfig={infoRailConfig} saveInfoRail={handleSaveInfoRail} />
      <NavbarSection initialConfig={navbarConfig} saveNavbar={handleSaveNavbar} />
    </main>
  );
}
