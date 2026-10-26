import AdminSidebarShell from "@/components/admin/admin-sidebar-shell";
import { MediaPickerProvider } from "@/components/admin/media/use-media-picker";
import { adminMenuData } from "@/components/layout/menu-data";
import { getModuleConfig } from "@/lib/modules/module-store";
import { MODULE_SIDEBAR_MAP } from "@/lib/modules/types";
import { extractUserRole, requireAdminAccess } from "@/lib/admin/require-admin";
import { permissionForAdminPath } from "@/lib/admin/permissions";
import { permissionsForRole } from "@/lib/admin/roles";
import type { MenuItem } from "@/components/layout/menu-data";

function filterMenuByPermissions(items: MenuItem[], permissions: Set<string>): MenuItem[] {
  return items.flatMap((item) => {
    const children = item.children ? filterMenuByPermissions(item.children, permissions) : undefined;
    const allowed = item.href ? permissions.has(permissionForAdminPath(item.href)) : Boolean(children?.length);
    return allowed ? [{ ...item, children }] : [];
  });
}

/**
 * Bewusst OHNE Suspense um `children`.
 *
 * Eine Suspense-Grenze hier hat die Antwort-Header rausgehen lassen, bevor
 * irgendeine Seite darunter ihr Modul-Gate erreicht hat. `notFound()` konnte
 * danach nur noch 404-*Inhalt* in eine bereits verschickte 200-Antwort
 * streamen: `/admin/shop` antwortete bei ausgeschaltetem Shop-Modul mit 200.
 * Betroffen war ausschliesslich `notFound()` — `redirect()` aus
 * `requireAdminAccess()` lieferte auch vorher schon einen echten 307, Next
 * behandelt die beiden unterschiedlich. Nachgemessen, nicht hergeleitet.
 *
 * Was hier awaited wird, braucht ohnehin jede Admin-Seite, bevor sie etwas
 * Sinnvolles rendern kann (Session-Rolle und Modul-Konfiguration fuer die
 * Sidebar). Gestreamt wird weiterhin — nur eine Ebene tiefer, in den
 * Suspense-Grenzen der Seiten um ihre eigentlichen Datenabfragen.
 */
export default async function AdminRootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Enforces the admin ROLE, not just a valid login: anonymous → /auth/login,
  // signed-in non-admin → /. This is the authoritative gate; the proxy's
  // cookie peek is only a cheap pre-filter.
  const user = await requireAdminAccess();
  const permissions = new Set(await permissionsForRole(extractUserRole(user)));

  const moduleConfig = await getModuleConfig();
  const hiddenIds = new Set(
    Object.entries(MODULE_SIDEBAR_MAP).flatMap(([key, ids]) =>
      moduleConfig[key as keyof typeof moduleConfig] ? [] : ids,
    ),
  );
  const moduleFilteredMenu = hiddenIds.size > 0
    ? adminMenuData.filter((item) => !hiddenIds.has(item.id))
    : adminMenuData;
  const filteredMenu = filterMenuByPermissions(moduleFilteredMenu, permissions);

  return (
    <MediaPickerProvider>
      {/* admin-scope tightens --radius: the admin UI is deliberately more
          angular than the public site. */}
      <div className="admin-scope min-h-screen">
        <AdminSidebarShell menuItems={filteredMenu}>{children}</AdminSidebarShell>
      </div>
    </MediaPickerProvider>
  );
}
