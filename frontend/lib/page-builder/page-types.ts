export const PAGE_TYPE_BUILDER = "builder_page";
export const PAGE_TYPE_SERVICE = "service_page";
export const PAGE_TYPE_LANDING = "landing_page";
export const HOME_PAGE_SLUG = "home";

export type PageType =
  | typeof PAGE_TYPE_BUILDER
  | typeof PAGE_TYPE_SERVICE
  | typeof PAGE_TYPE_LANDING;

/**
 * Page types that are publicly routable AND may carry page_sections /
 * components_section rows (Builder-Sektionen). Every page row has an id, so
 * "which page can host a section" is decided here and nowhere else — the public
 * renderer (lib/page-builder/repository.ts → fetchSectionsWithComponents) and
 * the admin loader (lib/admin/page-editor-data.ts) MUST use this same list.
 * They drifted once (admin filtered to builder_page only, while every code page
 * is landing_page) and live sections became unmanageable.
 */
export const PUBLIC_PAGE_TYPES = [
  PAGE_TYPE_BUILDER,
  PAGE_TYPE_LANDING,
  PAGE_TYPE_SERVICE,
];
