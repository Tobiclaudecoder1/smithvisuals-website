import type { BuilderPage, SavePagePayload } from "./types";
import { z } from "zod";

export const PAGE_DOCUMENT_SCHEMA_VERSION = 1;

export type PageDocument = {
  schemaVersion: typeof PAGE_DOCUMENT_SCHEMA_VERSION;
  title: string | null;
  css: string | null;
  maxWidth: number | null;
  maxWidthMobile: number | null;
  gutterX: number | null;
  gutterXMobile: number | null;
  style: SavePagePayload["style"];
  sections: NonNullable<SavePagePayload["sections"]>;
};

const componentSchema = z.object({
  stableId: z.string().uuid().optional(),
  componentKey: z.string().trim().min(1),
  instanceProps: z.record(z.string(), z.unknown()).optional(),
  props: z.record(z.string(), z.unknown()).optional(),
}).passthrough();

const sectionSchema = z.object({
  stableId: z.string().uuid().optional(),
  components: z.array(componentSchema).default([]),
}).passthrough();

export const pageDocumentSchema = z.object({
  schemaVersion: z.literal(PAGE_DOCUMENT_SCHEMA_VERSION),
  title: z.string().nullable(),
  css: z.string().nullable(),
  maxWidth: z.number().int().nullable(),
  maxWidthMobile: z.number().int().nullable(),
  gutterX: z.number().int().nullable(),
  gutterXMobile: z.number().int().nullable(),
  style: z.record(z.string(), z.unknown()).optional(),
  sections: z.array(sectionSchema),
});

export function createPageDocument(payload: SavePagePayload): PageDocument {
  return pageDocumentSchema.parse({
    schemaVersion: PAGE_DOCUMENT_SCHEMA_VERSION,
    title: payload.title ?? null,
    css: payload.css ?? null,
    maxWidth: payload.maxWidth ?? null,
    maxWidthMobile: payload.maxWidthMobile ?? null,
    gutterX: payload.gutterX ?? null,
    gutterXMobile: payload.gutterXMobile ?? null,
    style: payload.style ?? {},
    sections: payload.sections ?? [],
  }) as PageDocument;
}

export function documentToBuilderPage(
  document: PageDocument,
  identity: Pick<BuilderPage, "id" | "slug" | "status">,
): BuilderPage {
  document = pageDocumentSchema.parse(document) as PageDocument;
  const sections: BuilderPage["sections"] = document.sections.map((section, sectionIndex) => ({
    id: sectionIndex + 1,
    stableId: section.stableId,
    name: section.name ?? null,
    sortOrder: section.sortOrder ?? sectionIndex,
    css: section.css ?? null,
    mobileCss: section.mobileCss ?? null,
    minHeight: section.minHeight ?? null,
    minHeightMobile: section.minHeightMobile ?? null,
    maxWidth: section.maxWidth ?? null,
    maxWidthMobile: section.maxWidthMobile ?? null,
    paddingX: section.paddingX ?? null,
    paddingXMobile: section.paddingXMobile ?? null,
    paddingY: section.paddingY ?? null,
    paddingYMobile: section.paddingYMobile ?? null,
    backgroundColor: section.backgroundColor ?? null,
    backgroundImageUrl: section.backgroundImageUrl ?? null,
    ...section,
    display: section.display ?? undefined,
    flexDirection: section.flexDirection ?? undefined,
    flexWrap: section.flexWrap ?? undefined,
    flexJustify: section.flexJustify ?? undefined,
    flexAlign: section.flexAlign ?? undefined,
    components: (section.components ?? []).map((component, componentIndex) => ({
      id: componentIndex + 1,
      componentId: component.componentId ?? null,
      componentPropsId: null,
      sortOrder: component.sortOrder ?? componentIndex,
      componentKey: component.componentKey ?? "",
      componentName: component.componentKey ?? null,
      componentRenderMode: "registry" as const,
      componentTemplateHtml: null,
      componentSourceCode: null,
      css: component.css ?? null,
      mobileCss: component.mobileCss ?? null,
      customCss: component.customCss ?? null,
      customCssMobile: component.customCssMobile ?? null,
      width: component.width ?? null,
      widthMobile: component.widthMobile ?? null,
      height: component.height ?? null,
      heightMobile: component.heightMobile ?? null,
      align: component.align ?? null,
      mobileAlign: component.mobileAlign ?? null,
      ...component,
      instanceProps: component.instanceProps ?? component.props ?? {},
      props: component.instanceProps ?? component.props ?? {},
    })),
  }));
  return { ...identity, ...document, sections };
}
