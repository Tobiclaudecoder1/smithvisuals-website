import { cache } from "react";
import { unstable_cache } from "next/cache";
import { menuData, type MenuItem } from "@/components/layout/menu-data";
import { MENU_SERVICES_TAG, SERVICE_PAGES_TAG } from "@/lib/page-builder/cache";
import { PAGE_TYPE_SERVICE } from "@/lib/page-builder/page-types";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pages } from "@/lib/db/schema/pages";
import { getNavItems, type NavItem } from "@/lib/nav/nav-store";

type MenuVariant = "landing" | "default" | "shop";

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toMenuLabel(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function slugToLabel(slug: string) {
  return slug
    .split("-")
    .map((part) => (part.length > 0 ? part[0]!.toUpperCase() + part.slice(1) : part))
    .join(" ");
}

async function fetchServiceChildrenFromDb(): Promise<MenuItem[]> {
  // Public menu: published service pages only (was RLS pages_public_read_published).
  let rows: { slug: string; title: string | null; defaultProps: unknown }[];
  try {
    rows = await db
      .select({ slug: pages.slug, title: pages.title, defaultProps: pages.defaultProps })
      .from(pages)
      .where(and(eq(pages.status, "published"), eq(pages.pageType, PAGE_TYPE_SERVICE)))
      // ASC is NULLS LAST in Postgres — matches the old nullsFirst: false.
      .orderBy(asc(pages.title));
  } catch (error) {
    // Reached from both public layouts; a throw here 500s the whole site.
    console.error("[services-menu] failed to load service pages", error);
    return [];
  }

  return rows
    .map((entry) => {
      const slug = entry.slug.trim().toLowerCase();
      if (slug.length === 0) return null;

      const fromTitle = toMenuLabel(entry.title);
      const fromDefaultProps = isRecord(entry.defaultProps)
        ? toMenuLabel(entry.defaultProps.title)
        : "";
      const name = fromTitle || fromDefaultProps || slugToLabel(slug);

      return {
        id: `service-${slug}`,
        name,
        href: `/services/${slug}`,
      } as MenuItem;
    })
    .filter((value): value is MenuItem => Boolean(value));
}

const getCachedServiceChildren = cache(async () => {
  if (process.env.NODE_ENV !== "production") {
    return fetchServiceChildrenFromDb();
  }

  const readCached = unstable_cache(fetchServiceChildrenFromDb, ["menu-services"], {
    tags: [SERVICE_PAGES_TAG, MENU_SERVICES_TAG],
    revalidate: 300,
  });

  const cachedResult = await readCached();
  if (cachedResult.length > 0) return cachedResult;

  // Avoid stale empty cache after new services are published.
  return fetchServiceChildrenFromDb();
});

function replaceServicesChildren(items: MenuItem[], children: MenuItem[]): MenuItem[] {
  return items.map((item) =>
    item.id === "services"
      ? {
          ...item,
          children,
        }
      : item,
  );
}

/** Convert DB NavItem tree to MenuItem format */
function navItemsToMenuItems(items: NavItem[]): MenuItem[] {
  return items.map((item) => ({
    id: item.key,
    name: item.label,
    href: item.href,
    description: item.description,
    imageUrl: item.imageUrl,
    children: item.children ? navItemsToMenuItems(item.children) : undefined,
  }));
}

export async function getMenuDataForVariant(variant: MenuVariant): Promise<MenuItem[]> {
  // Try DB-driven nav items first
  const dbItems = await getNavItems(variant);

  if (dbItems.length > 0) {
    const base = navItemsToMenuItems(dbItems);

    // If there's a "services" entry, fill in its children from the services DB
    const servicesItem = base.find((item) => item.id === "services");
    if (servicesItem) {
      const dynamicChildren = await getCachedServiceChildren();
      if (dynamicChildren.length > 0) {
        return replaceServicesChildren(base, dynamicChildren);
      }
    }

    return base;
  }

  // Fallback to hardcoded menu data
  const base = menuData[variant];
  const staticChildren = base.find((item) => item.id === "services")?.children ?? [];
  const dynamicChildren = await getCachedServiceChildren();
  const resolvedChildren = dynamicChildren.length > 0 ? dynamicChildren : staticChildren;

  return replaceServicesChildren(base, resolvedChildren);
}
