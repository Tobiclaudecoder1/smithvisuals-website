export const ADMIN_PERMISSIONS = [
  { key: "dashboard.view", label: "Dashboard ansehen", group: "Übersicht" },
  { key: "analytics.view", label: "Analyse ansehen", group: "Übersicht" },
  { key: "pages.manage", label: "Seiten und SEO verwalten", group: "Inhalte" },
  { key: "content.manage", label: "Blog, Medien und Inhalte verwalten", group: "Inhalte" },
  { key: "events.manage", label: "Events und Termine verwalten", group: "Fachmodule" },
  { key: "customers.manage", label: "Kunden verwalten", group: "Fachmodule" },
  { key: "shop.manage", label: "Shop verwalten", group: "Fachmodule" },
  { key: "communication.manage", label: "Kontakt und Newsletter verwalten", group: "Kommunikation" },
  { key: "users.manage", label: "Benutzer verwalten", group: "System" },
  { key: "roles.manage", label: "Rollen und Rechte verwalten", group: "System" },
  { key: "navigation.manage", label: "Navigation verwalten", group: "System" },
  { key: "security.manage", label: "Sicherheit und Bugs verwalten", group: "System" },
  { key: "settings.manage", label: "Einstellungen und Module verwalten", group: "System" },
  { key: "interfaces.manage", label: "Schnittstellen und MCP verwalten", group: "System" },
  { key: "system.full", label: "Nicht zugeordnete Systembereiche verwalten", group: "System" },
] as const;

export type AdminPermission = (typeof ADMIN_PERMISSIONS)[number]["key"];
export const ALL_ADMIN_PERMISSIONS = ADMIN_PERMISSIONS.map((item) => item.key);

const ROUTES: Array<[string, AdminPermission]> = [
  ["/admin/users/roles", "roles.manage"],
  ["/admin/users", "users.manage"],
  ["/admin/user", "users.manage"],
  ["/admin/analytics", "analytics.view"],
  ["/admin/seiten", "pages.manage"],
  ["/admin/pagebuilder", "pages.manage"],
  ["/admin/page-builder", "pages.manage"],
  ["/admin/componenten", "pages.manage"],
  ["/admin/preview/component", "pages.manage"],
  ["/admin/components", "pages.manage"],
  ["/admin/seo", "pages.manage"],
  ["/admin/redirects", "pages.manage"],
  ["/admin/blog", "content.manage"],
  ["/admin/media", "content.manage"],
  ["/admin/testimonials", "content.manage"],
  ["/admin/quiz", "content.manage"],
  ["/admin/qr-codes", "content.manage"],
  ["/admin/legal", "content.manage"],
  ["/admin/events", "events.manage"],
  ["/admin/termine", "events.manage"],
  ["/admin/appointments", "events.manage"],
  ["/admin/services", "events.manage"],
  ["/admin/kunden", "customers.manage"],
  ["/admin/shop", "shop.manage"],
  ["/admin/contact", "communication.manage"],
  ["/admin/newsletter", "communication.manage"],
  ["/admin/messages", "communication.manage"],
  ["/admin/reviews", "content.manage"],
  ["/admin/navigation", "navigation.manage"],
  ["/admin/revalidate-nav", "navigation.manage"],
  ["/admin/categories", "navigation.manage"],
  ["/admin/security", "security.manage"],
  ["/admin/bugs", "security.manage"],
  ["/admin/settings", "settings.manage"],
  ["/admin/mcp", "interfaces.manage"],
  ["/admin/docs", "dashboard.view"],
  ["/admin", "dashboard.view"],
];

export function permissionForAdminPath(pathname: string): AdminPermission {
  const normalized = pathname.startsWith("/api/admin/")
    ? pathname.replace("/api/admin/", "/admin/")
    : pathname.startsWith("/preview/") ? "/admin/pagebuilder" : pathname;
  return ROUTES.find(([prefix]) => normalized === prefix || (prefix !== "/admin" && normalized.startsWith(`${prefix}/`)))?.[1]
    ?? "system.full";
}

export function normalizePermissions(value: unknown): AdminPermission[] {
  const allowed = new Set<string>(ALL_ADMIN_PERMISSIONS);
  return Array.isArray(value)
    ? [...new Set(value.filter((item): item is AdminPermission => typeof item === "string" && allowed.has(item)))]
    : [];
}

const PERMISSION_LANDING: Partial<Record<AdminPermission, string>> = {
  "dashboard.view": "/admin",
  "pages.manage": "/admin/seiten",
  "content.manage": "/admin/blog",
  "analytics.view": "/admin/analytics",
  "events.manage": "/admin/events",
  "customers.manage": "/admin/kunden",
  "shop.manage": "/admin/shop",
  "communication.manage": "/admin/contact",
  "users.manage": "/admin/users",
  "roles.manage": "/admin/users/roles",
  "navigation.manage": "/admin/navigation",
  "security.manage": "/admin/security",
  "settings.manage": "/admin/settings/modules",
  "interfaces.manage": "/admin/mcp",
};

export function firstAdminPath(permissions: AdminPermission[]): string | null {
  for (const permission of permissions) {
    const path = PERMISSION_LANDING[permission];
    if (path) return path;
  }
  return null;
}
