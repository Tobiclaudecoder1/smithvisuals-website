import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import SettingsPageHeader from "@/components/admin/settings/settings-page-header";
import { LayoutGrid } from "lucide-react";
import {
  ModulesSection,
  AuthSection,
  MaintenanceSection,
} from "@/components/admin/settings/modules-settings";
import { getModuleConfig, saveModuleConfig } from "@/lib/modules/module-store";
import type { ModuleConfig } from "@/lib/modules/types";
import { getAuthConfig, saveAuthConfig } from "@/lib/auth/auth-store";
import type { AuthConfig } from "@/lib/auth/auth-store";
import {
  getMaintenanceConfig,
  saveMaintenanceConfig,
} from "@/lib/maintenance/maintenance-store";
import type { MaintenanceConfig } from "@/lib/maintenance/types";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "Module | Admin" };

export default function SettingsModulesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Lade Einstellungen..." animation="spinner" />
        </div>
      }
    >
      <SettingsModulesContent />
    </Suspense>
  );
}

async function SettingsModulesContent() {
  noStore();

  const [moduleConfig, authConfig, maintenanceConfig] = await Promise.all([
    getModuleConfig(),
    getAuthConfig(),
    getMaintenanceConfig(),
  ]);

  async function handleSaveModules(config: ModuleConfig): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return saveModuleConfig(config);
  }

  async function handleSaveAuth(config: AuthConfig): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return saveAuthConfig(config);
  }

  async function handleSaveMaintenance(
    config: MaintenanceConfig,
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return saveMaintenanceConfig(config);
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 space-y-6">
      <SettingsPageHeader
        title="Module"
        description="Aktiviere oder deaktiviere Features und konfiguriere Authentifizierung."
        icon={<LayoutGrid className="h-5 w-5" />}
      />
      <MaintenanceSection
        initialConfig={maintenanceConfig}
        saveMaintenance={handleSaveMaintenance}
      />
      <ModulesSection initialConfig={moduleConfig} saveModules={handleSaveModules} />
      <AuthSection initialConfig={authConfig} saveAuth={handleSaveAuth} />
    </main>
  );
}
