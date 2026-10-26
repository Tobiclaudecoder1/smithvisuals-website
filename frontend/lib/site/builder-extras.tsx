import type { ReactNode } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pages } from "@/lib/db/schema/pages";
import { fetchSectionsWithComponents } from "@/lib/page-builder/repository";
import { renderBuilderComponent } from "@/components/pagebuilder/shared/component-registry";
import { getPropsClassName } from "@/lib/page-builder/runtime-html";
import { buildBuilderRuntimeCss } from "@/lib/page-builder/runtime-css";
import type { BuilderPage } from "@/lib/page-builder/types";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Page-Builder-Sektionen INNERHALB von Code-Seiten.
// Code-Seiten haben eine pages-Row → können page_sections/components_section
// tragen. Diese werden hier gerendert und als zusätzliche OrderedSections-Keys
// (camelCase des Component-Keys) eingehängt → Reihenfolge/Sichtbarkeit über
// dasselbe widgetOrder/sectionVisibility-System, Props über den Prop-Editor
// (bestehendes Builder-Gruppen-Mapping).
// ---------------------------------------------------------------------------

export const toCamelKey = (key: string) =>
  key.replace(/_(\w)/g, (_, c: string) => c.toUpperCase());

export type BuilderExtraDef = {
  key: string;
  label: string;
  sectionId: number;
  componentKey: string;
};

export type BuilderExtras = {
  nodes: Record<string, ReactNode>;
  defs: BuilderExtraDef[];
};

const EMPTY: BuilderExtras = { nodes: {}, defs: [] };

export async function getBuilderExtras(slug: string): Promise<BuilderExtras> {
  try {
    const [page] = await db
      .select({ id: pages.id })
      .from(pages)
      .where(eq(pages.slug, slug))
      .limit(1);
    if (!page) return EMPTY;

    // Public path — no `admin: true`, so the repository keeps enforcing what the
    // old RLS policies did (parent page published + component active).
    const sections = await fetchSectionsWithComponents(page.id);
    if (!sections || sections.length === 0) return EMPTY;

    // Sektions-CSS (min-height, padding, grid …) über die bestehende Runtime.
    const pseudoPage = {
      id: page.id,
      title: null,
      slug,
      status: "published",
      css: null,
      maxWidth: null,
      maxWidthMobile: null,
      gutterX: null,
      gutterXMobile: null,
      sections,
    } as unknown as BuilderPage;
    const runtimeCss = buildBuilderRuntimeCss(pseudoPage);

    const nodes: Record<string, ReactNode> = {};
    const defs: BuilderExtraDef[] = [];

    sections.forEach((section, i) => {
      const firstKey = section.components[0]?.componentKey ?? `section_${section.id}`;
      let key = toCamelKey(firstKey);
      if (key in nodes) key = `${key}_${section.id}`; // Duplikat-Schutz

      defs.push({
        key,
        label: `Builder: ${section.name?.trim() || firstKey}`,
        sectionId: section.id,
        componentKey: firstKey,
      });

      nodes[key] = (
        <section className={cn("relative", `builder-section-${section.id}`)}>
          {i === 0 ? (
            <>
              <style dangerouslySetInnerHTML={{ __html: runtimeCss }} />
            </>
          ) : null}
          {section.components.map((component) => (
            <div
              key={component.id}
              className={cn(
                `builder-component-${component.id}`,
                component.css ?? undefined,
                getPropsClassName(component.props),
              )}
              data-component-key={component.componentKey}
            >
              {renderBuilderComponent(component.componentKey, component.props, {
                templateHtml: component.componentTemplateHtml,
              })}
            </div>
          ))}
        </section>
      );
    });

    return { nodes, defs };
  } catch (error) {
    // Builder-Extras dürfen eine Code-Seite niemals brechen — aber ein
    // stiller Fallback auf EMPTY hat schon einmal sämtliche Builder-Sektionen
    // unsichtbar gemacht. Daher immer laut loggen.
    console.error(`[builder-extras] failed for slug "${slug}"`, error);
    return EMPTY;
  }
}
