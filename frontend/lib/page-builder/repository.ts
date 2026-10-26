import { and, asc, eq, inArray, sql, type InferSelectModel } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { components, componentsSection } from "@/lib/db/schema/components";
import { pageSections, pages } from "@/lib/db/schema/pages";
// Page types the old `pages_public_read_published` RLS policy exposed to anon —
// same predicate the sibling policies on page_sections / components_section
// repeated through the page_id FK. Shared with the admin loader.
import { PUBLIC_PAGE_TYPES } from "@/lib/page-builder/page-types";
import { sanitizeStyleProps } from "@/lib/page-builder/style-props";
import type { BuilderComponent, BuilderSection } from "@/lib/page-builder/types";

export type FetchSectionsOptions = {
  /**
   * Service-role equivalent. `true` skips the public visibility filters that
   * used to be enforced by RLS (parent page published + component active) and
   * is only valid from a caller that has already authenticated an admin.
   * Defaults to `false` — fail closed.
   */
  admin?: boolean;
};

const sectionColumns = {
  id: pageSections.id,
  stableId: pageSections.stableId,
  name: pageSections.name,
  sortOrder: pageSections.sortOrder,
  css: pageSections.css,
  mobileCss: pageSections.mobileCss,
  minHeight: pageSections.minHeight,
  minHeightMobile: pageSections.minHeightMobile,
  maxWidth: pageSections.maxWidth,
  maxWidthMobile: pageSections.maxWidthMobile,
  paddingX: pageSections.paddingX,
  paddingXMobile: pageSections.paddingXMobile,
  paddingY: pageSections.paddingY,
  paddingYMobile: pageSections.paddingYMobile,
  backgroundColor: pageSections.backgroundColor,
  backgroundImageUrl: pageSections.backgroundImageUrl,
  display: pageSections.display,
  flexDirection: pageSections.flexDirection,
  flexWrap: pageSections.flexWrap,
  flexJustify: pageSections.flexJustify,
  flexAlign: pageSections.flexAlign,
  gap: pageSections.gap,
  gridCols: pageSections.gridCols,
  gridRows: pageSections.gridRows,
  borderWidth: pageSections.borderWidth,
  borderColor: pageSections.borderColor,
  borderRadius: pageSections.borderRadius,
  shadow: pageSections.shadow,
  opacity: pageSections.opacity,
  overflow: pageSections.overflow,
  zIndex: pageSections.zIndex,
  style: pageSections.style,
};

/** `numeric` comes back from node-postgres as a string; the editor wants a number. */
function toNumber(value: string | number | null): number | null {
  if (value === null) return null;
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export async function fetchSectionsWithComponents(
  pageId: number,
  options: FetchSectionsOptions = {},
): Promise<BuilderSection[] | null> {
  const isAdmin = options.admin === true;

  try {
    const sectionRows = isAdmin
      ? await db
          .select(sectionColumns)
          .from(pageSections)
          .where(eq(pageSections.pageId, pageId))
          .orderBy(asc(pageSections.sortOrder))
      : await db
          .select(sectionColumns)
          .from(pageSections)
          // Replaces `page_sections_public_read_published_pages`: sections are
          // only visible while their parent page is published and publicly
          // routable.
          .innerJoin(pages, eq(pages.id, pageSections.pageId))
          .where(
            and(
              eq(pageSections.pageId, pageId),
              eq(pages.status, "published"),
              inArray(pages.pageType, PUBLIC_PAGE_TYPES),
            ),
          )
          .orderBy(asc(pageSections.sortOrder));

    const sections = sectionRows.map(mapSection);
    const sectionIds = sections.map((section) => section.id);

    const componentMap = new Map<number, BuilderComponent[]>();

    if (sectionIds.length > 0) {
      const instances = await db
        .select({
          id: componentsSection.id,
          stableId: componentsSection.stableId,
          componentId: componentsSection.componentId,
          pageSectionId: componentsSection.pageSectionId,
          sortOrder: componentsSection.sortOrder,
          instanceProps: componentsSection.instanceProps,
          css: componentsSection.css,
          mobileCss: componentsSection.mobileCss,
          width: componentsSection.width,
          height: componentsSection.height,
          widthMobile: componentsSection.widthMobile,
          heightMobile: componentsSection.heightMobile,
          align: componentsSection.align,
          mobileAlign: componentsSection.mobileAlign,
          style: componentsSection.style,
          componentKey: components.key,
          componentName: components.name,
          componentDefaultProps: components.defaultProps,
          componentRenderMode: components.renderMode,
          componentTemplateHtml: components.templateHtml,
          componentSourceCode: components.sourceCode,
        })
        .from(componentsSection)
        // `components!inner (...)` in the old PostgREST query.
        .innerJoin(components, eq(components.id, componentsSection.componentId))
        .where(
          and(
            inArray(componentsSection.pageSectionId, sectionIds),
            // Replaces `components_public_read_active`: an admin editing the
            // page still sees deactivated definitions, the public site does not.
            isAdmin
              ? undefined
              : sql`${components.isActive} is distinct from false`,
          ),
        )
        .orderBy(asc(componentsSection.sortOrder));

      for (const instance of instances) {
        if (!instance.pageSectionId) continue;
        const mapped = mapComponent(instance);
        if (!mapped) continue;

        const current = componentMap.get(instance.pageSectionId) ?? [];
        current.push(mapped);
        componentMap.set(instance.pageSectionId, current);
      }
    }

    return sections.map((section) => ({
      ...section,
      components: componentMap.get(section.id) ?? [],
    }));
  } catch (error) {
    // Parity with the supabase version: a query failure was reported as `null`,
    // which callers turn into a 404 / empty render rather than a crash.
    console.error(
      `[page-builder] fetchSectionsWithComponents failed for pageId ${pageId} (admin=${isAdmin})`,
      error,
    );
    return null;
  }
}

type SectionRow = Pick<
  InferSelectModel<typeof pageSections>,
  keyof typeof sectionColumns
>;

function mapSection(section: SectionRow): BuilderSection {
  return {
    id: section.id,
    stableId: section.stableId,
    name: section.name,
    sortOrder: section.sortOrder,
    css: section.css,
    mobileCss: section.mobileCss,
    minHeight: section.minHeight,
    minHeightMobile: section.minHeightMobile,
    maxWidth: section.maxWidth,
    maxWidthMobile: section.maxWidthMobile,
    paddingX: section.paddingX,
    paddingXMobile: section.paddingXMobile,
    paddingY: section.paddingY,
    paddingYMobile: section.paddingYMobile,
    backgroundColor: section.backgroundColor,
    backgroundImageUrl: section.backgroundImageUrl,
    display: section.display ?? undefined,
    flexDirection: section.flexDirection ?? undefined,
    flexWrap: section.flexWrap ?? undefined,
    flexJustify: section.flexJustify ?? undefined,
    flexAlign: section.flexAlign ?? undefined,
    gap: section.gap,
    gridCols: section.gridCols,
    gridRows: section.gridRows,
    borderWidth: section.borderWidth,
    borderColor: section.borderColor,
    borderRadius: section.borderRadius,
    shadow: section.shadow,
    opacity: toNumber(section.opacity),
    overflow: section.overflow,
    zIndex: section.zIndex,
    // Auch beim Lesen sanitisieren — deckt Zeilen ab, die nicht über
    // save-page.ts kamen (seed.sql, psql), und liefert {} statt undefined.
    style: sanitizeStyleProps(section.style),
    components: [],
  };
}

type InstanceRow = {
  id: number;
  stableId: string;
  componentId: number | null;
  pageSectionId: number | null;
  sortOrder: number | null;
  instanceProps: unknown;
  css: string | null;
  mobileCss: string | null;
  width: number | null;
  height: number | null;
  widthMobile: number | null;
  heightMobile: number | null;
  align: string | null;
  mobileAlign: string | null;
  style: unknown;
  componentKey: string | null;
  componentName: string | null;
  componentDefaultProps: unknown;
  componentRenderMode: string | null;
  componentTemplateHtml: string | null;
  componentSourceCode: string | null;
};

function asProps(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function mapComponent(instance: InstanceRow): BuilderComponent | null {
  if (!instance.componentKey) {
    return null;
  }

  const defaultProps = asProps(instance.componentDefaultProps);
  const instanceProps = asProps(instance.instanceProps);

  return {
    id: instance.id,
    stableId: instance.stableId,
    componentId: instance.componentId,
    componentPropsId: null,
    sortOrder: instance.sortOrder,
    componentKey: instance.componentKey,
    componentName: instance.componentName,
    componentRenderMode:
      instance.componentRenderMode === "html" ? "html" : "registry",
    componentTemplateHtml: instance.componentTemplateHtml ?? null,
    componentSourceCode: instance.componentSourceCode ?? null,
    css: instance.css,
    mobileCss: instance.mobileCss,
    width: instance.width,
    widthMobile: instance.widthMobile,
    height: instance.height,
    heightMobile: instance.heightMobile,
    align: instance.align,
    mobileAlign: instance.mobileAlign,
    instanceProps,
    props: { ...defaultProps, ...instanceProps },
    style: sanitizeStyleProps(instance.style),
  };
}
