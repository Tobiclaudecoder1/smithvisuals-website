import { and, arrayContains, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { navItems } from "@/lib/db/schema/nav";
import { unstable_cache } from "next/cache";
import { revalidateTag } from "next/cache";
import { getLocale } from "@/lib/i18n/locale";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";

async function safeLocale(): Promise<Locale> {
  try {
    return await getLocale();
  } catch {
    return DEFAULT_LOCALE;
  }
}

export const NAV_TAG = "nav:items";
export const navScopeTag = (scope: string) => `nav:${scope}`;

export type NavItem = {
  id: number;
  key: string;
  label: string;
  href?: string;
  children?: NavItem[];
  opensNewTab: boolean;
  badge?: string;
  iconName?: string;
  /** Mega-menu teaser text (locale-resolved) */
  description?: string;
  /** Mega-menu image URL */
  imageUrl?: string;
};

/**
 * Menu positions ("Menü-Positionen"), WordPress style. A nav item can sit in
 * several positions at once via its `scopes` array.
 * - `landing` / `default` — the navbar of the respective layout
 * - `footer_main` — the footer's own sitemap columns (used when the footer is
 *   configured with `navSource: "footer"` instead of mirroring the navbar)
 * - `footer` — the small legal/contact link row at the bottom of the footer
 */
export type NavScope =
  | "landing"
  | "default"
  | "shop"
  | "admin"
  | "footer"
  | "footer_main";

type LocaleMap = Record<string, string> | null;

type DbNavRow = {
  id: number;
  key: string;
  label: string;
  labels: LocaleMap;
  href: string | null;
  parent_id: number | null;
  sort_order: number;
  is_active: boolean;
  scopes: string[];
  opens_new_tab: boolean;
  badge: string | null;
  badges: LocaleMap;
  icon_name: string | null;
  description: string | null;
  descriptions: LocaleMap;
  image_url: string | null;
};

/** Pick the locale-specific value from a JSONB map, falling back to the German base. */
function pickLocale(map: LocaleMap, locale: Locale, fallback: string | null): string | null {
  if (locale !== DEFAULT_LOCALE && map && typeof map[locale] === "string" && map[locale].trim()) {
    return map[locale];
  }
  return fallback;
}

function buildTree(rows: DbNavRow[], locale: Locale): NavItem[] {
  const map = new Map<number, NavItem>();

  for (const row of rows) {
    map.set(row.id, {
      id: row.id,
      key: row.key,
      label: pickLocale(row.labels, locale, row.label) || row.label,
      href: row.href ?? undefined,
      opensNewTab: row.opens_new_tab,
      badge: pickLocale(row.badges, locale, row.badge) || undefined,
      iconName: row.icon_name ?? undefined,
      description: pickLocale(row.descriptions, locale, row.description) || undefined,
      imageUrl: row.image_url ?? undefined,
    });
  }

  const roots: NavItem[] = [];

  for (const row of rows) {
    const item = map.get(row.id)!;
    if (row.parent_id === null) {
      roots.push(item);
    } else {
      const parent = map.get(row.parent_id);
      if (parent) {
        if (!parent.children) {
          parent.children = [];
        }
        parent.children.push(item);
      } else {
        // Orphaned item (parent not in scope) — treat as root
        roots.push(item);
      }
    }
  }

  return roots;
}

async function fetchNavItemsFromDb(scope: NavScope, locale: Locale): Promise<NavItem[]> {
  // AUTHZ: the old RLS policy `nav_items_public_read_active` let anon/authenticated
  // read only rows with is_active = true. Kept verbatim as the WHERE below so the
  // public nav never leaks hidden entries now that RLS is gone.
  const rows = await db
    .select({
      id: navItems.id,
      key: navItems.key,
      label: navItems.label,
      labels: navItems.labels,
      href: navItems.href,
      parent_id: navItems.parentId,
      sort_order: navItems.sortOrder,
      is_active: navItems.isActive,
      scopes: navItems.scopes,
      opens_new_tab: navItems.opensNewTab,
      badge: navItems.badge,
      badges: navItems.badges,
      icon_name: navItems.iconName,
      description: navItems.description,
      descriptions: navItems.descriptions,
      image_url: navItems.imageUrl,
    })
    .from(navItems)
    .where(and(eq(navItems.isActive, true), arrayContains(navItems.scopes, [scope])))
    .orderBy(asc(navItems.sortOrder));

  if (rows.length === 0) return [];

  return buildTree(rows as DbNavRow[], locale);
}

export async function getNavItems(
  scope: NavScope,
  localeArg?: Locale,
): Promise<NavItem[]> {
  const locale = localeArg ?? (await safeLocale());
  const getCached = unstable_cache(
    () => fetchNavItemsFromDb(scope, locale),
    [`nav-items-${scope}-${locale}`],
    {
      tags: [NAV_TAG, navScopeTag(scope)],
      revalidate: 300,
    },
  );

  try {
    return await getCached();
  } catch (error) {
    // An empty nav renders a site-wide empty header; never swallow the reason.
    console.error(`[nav-store] failed to load nav items for scope ${scope}`, error);
    return [];
  }
}

export async function revalidateNav(scope?: NavScope): Promise<void> {
  revalidateTag(NAV_TAG, "max");
  if (scope) {
    revalidateTag(navScopeTag(scope), "max");
  } else {
    revalidateTag(navScopeTag("landing"), "max");
    revalidateTag(navScopeTag("default"), "max");
    revalidateTag(navScopeTag("shop"), "max");
    revalidateTag(navScopeTag("admin"), "max");
    revalidateTag(navScopeTag("footer"), "max");
  }
}
