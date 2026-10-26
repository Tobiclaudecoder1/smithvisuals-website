import { revalidatePath, revalidateTag } from "next/cache";
import { normalizeBuilderSlug } from "./reserved-slugs";

export const BUILDER_PAGES_TAG = "builder:pages";
export const BUILDER_COMPONENTS_TAG = "builder:components";
export const SERVICE_PAGES_TAG = "service-pages";
export const MENU_SERVICES_TAG = "menu:services";
export const NAV_TAG = "nav:items";

export function builderPageTag(slug: string) {
  return `builder:page:${normalizeBuilderSlug(slug)}`;
}

export function builderComponentTag(key: string) {
  return `builder:component:${normalizeBuilderSlug(key)}`;
}

export function revalidateBuilderPages(slug?: string) {
  revalidateTag(BUILDER_PAGES_TAG, "max");

  if (slug) {
    revalidateTag(builderPageTag(slug), "max");
  }
}

export function revalidateBuilderComponents(key?: string) {
  revalidateTag(BUILDER_COMPONENTS_TAG, "max");

  if (key) {
    revalidateTag(builderComponentTag(key), "max");
  }
}

export function revalidateAdminRoutes(slug?: string) {
  // Invalidate the admin layout tree so /admin and all /admin/* pages refresh.
  revalidatePath("/admin", "layout");
  revalidatePath("/admin");
  revalidatePath("/admin/pagebuilder");
  revalidatePath("/admin/pagebuilder/page/[slug]", "page");
  revalidatePath("/admin/components");

  if (slug) {
    const normalized = normalizeBuilderSlug(slug);
    revalidatePath(`/admin/pagebuilder/page/${normalized}`);
    revalidatePath(`/${normalized}`);
  }
}

export function revalidatePublicRoutes(slug?: string) {
  // Flush root layout tree so all public routes re-render with latest props.
  revalidatePath("/", "layout");
  revalidatePath("/");

  if (slug) {
    const normalized = normalizeBuilderSlug(slug);
    if (normalized === "home") {
      revalidatePath("/");
    } else {
      revalidatePath(`/${normalized}`);
    }
  }
}

export function revalidateServiceRoutes(slug?: string) {
  revalidateTag(SERVICE_PAGES_TAG, "max");
  revalidateTag(MENU_SERVICES_TAG, "max");
  revalidatePath("/services/[slug]", "page");

  if (slug) {
    const normalized = normalizeBuilderSlug(slug);
    revalidateTag(`service-page:${normalized}`, "max");
    revalidatePath(`/services/${normalized}`);
  }
}

export function revalidateBuilderRoutes(slug?: string) {
  revalidateBuilderPages(slug);
  revalidateBuilderComponents();
  revalidateAdminRoutes(slug);
  revalidatePublicRoutes(slug);
  revalidateServiceRoutes(slug);
}

export function revalidateNavRoutes(): void {
  revalidateTag(NAV_TAG, "max");
  revalidateTag("nav:landing", "max");
  revalidateTag("nav:default", "max");
  revalidateTag("nav:footer", "max");
  revalidateTag("nav:footer_main", "max");
  revalidateTag("nav:admin", "max");
  revalidatePath("/", "layout");
}
