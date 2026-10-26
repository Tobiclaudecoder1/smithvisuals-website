"use client";

import { useCallback, useMemo, useState } from "react";
import { getDefaultPropsForBuilderComponent } from "@/components/pagebuilder/shared/component-registry";
import { inferPropsSchemaFromProps } from "@/lib/page-builder/props-schema";
import type { StyleProps } from "@/lib/page-builder/style-props";
import type {
  EditorAvailableComponent,
  EditorPageData,
} from "@/lib/page-builder/types";
import {
  localId,
  moveComponentInSections,
  reorder,
  withProp,
  type LocalComponent,
  type LocalPage,
  type LocalSection,
  type Selection,
} from "./editor-utils";

export function toEditorState(page: EditorPageData): LocalPage {
  return {
    ...page,
    sections: page.sections.map((section) => ({
      ...section,
      localId: localId("section"),
      components: section.components.map((component) => ({
        ...component,
        localId: localId("component"),
      })),
    })),
  };
}

export function resolveDefaultProps(
  componentKey: string,
  availableComponents: EditorAvailableComponent[],
) {
  const fromAvailable = availableComponents.find((item) => item.key === componentKey);
  if (fromAvailable && Object.keys(fromAvailable.defaultProps).length > 0) {
    return { ...fromAvailable.defaultProps };
  }
  return getDefaultPropsForBuilderComponent(componentKey);
}

export function getComponentDisplayName(
  component: LocalComponent,
  availableComponents: EditorAvailableComponent[],
) {
  const fromDb = availableComponents.find((item) => item.key === component.componentKey);
  return fromDb?.name ?? fromDb?.key ?? component.componentKey;
}

export function getComponentPropsSchema(
  component: LocalComponent,
  availableComponents: EditorAvailableComponent[],
) {
  const fromDb = availableComponents.find((item) => item.key === component.componentKey);
  if (fromDb && Object.keys(fromDb.propsSchema).length > 0) {
    return fromDb.propsSchema;
  }

  return inferPropsSchemaFromProps(
    component.props && typeof component.props === "object" ? component.props : {},
  );
}

function emptySection(name: string): Omit<LocalSection, "localId"> {
  return {
    id: -1,
    // Die stableId entsteht hier, nicht erst im Server — sonst bekäme die
    // Section bei jedem weiteren Speichern ohne Reload eine neue UUID und
    // damit eine neue DB-Zeile (alte wird gelöscht, Komponenten per Cascade).
    stableId: crypto.randomUUID(),
    name,
    sortOrder: 0,
    css: null,
    mobileCss: null,
    minHeight: null,
    minHeightMobile: null,
    maxWidth: null,
    maxWidthMobile: null,
    paddingX: null,
    paddingXMobile: null,
    paddingY: null,
    paddingYMobile: null,
    backgroundColor: null,
    backgroundImageUrl: null,
    display: "block",
    flexDirection: undefined,
    flexWrap: undefined,
    flexJustify: undefined,
    flexAlign: undefined,
    gap: null,
    gridCols: null,
    gridRows: null,
    borderWidth: null,
    borderColor: null,
    borderRadius: null,
    shadow: null,
    opacity: null,
    overflow: null,
    zIndex: null,
    components: [],
  };
}

/**
 * `undefined` im Patch entfernt den Key wirklich aus dem Objekt — ein
 * gespeichertes `undefined` würde die Vererbung von Section/Seite blockieren.
 */
function applyStylePatch(current: StyleProps | undefined, patch: Partial<StyleProps>): StyleProps {
  const next: StyleProps = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) delete next[key as keyof StyleProps];
    else (next as Record<string, unknown>)[key] = value;
  }
  return next;
}

/** Kopie ohne DB-Identität — beim Speichern entstehen daraus neue Zeilen. */
function cloneComponent(component: LocalComponent): LocalComponent {
  return {
    ...component,
    id: -1,
    stableId: crypto.randomUUID(),
    componentPropsId: null,
    localId: localId("component"),
    props: JSON.parse(JSON.stringify(component.props ?? {})),
    instanceProps: JSON.parse(JSON.stringify(component.instanceProps ?? {})),
  };
}

export function useBuilderPage(
  initialPage: EditorPageData,
  availableComponents: EditorAvailableComponent[],
) {
  const initial = useMemo(() => toEditorState(initialPage), [initialPage]);
  const [page, setPageState] = useState<LocalPage>(initial);
  // „Ungespeichert" ist abgeleitet, kein eigenes Flag: `markSaved()` bekommt den
  // Stand, der tatsächlich gespeichert wurde. Wird währenddessen weiter
  // editiert, zeigt `page !== savedPage` das korrekt weiter an — ein Flag würde
  // die Änderungen aus der Speicher-Laufzeit still verwerfen.
  const [savedPage, setSavedPage] = useState<LocalPage>(initial);

  const mutate = useCallback((updater: (prev: LocalPage) => LocalPage) => {
    setPageState(updater);
  }, []);

  const mutateSections = useCallback(
    (updater: (sections: LocalSection[]) => LocalSection[]) => {
      mutate((prev) => {
        const sections = updater(prev.sections);
        return sections === prev.sections ? prev : { ...prev, sections };
      });
    },
    [mutate],
  );

  const api = useMemo(
    () => ({
      updatePageField<K extends keyof LocalPage>(key: K, value: LocalPage[K]) {
        mutate((prev) => ({ ...prev, [key]: value }));
      },

      updateSection(sectionLocalId: string, updater: (section: LocalSection) => LocalSection) {
        mutateSections((sections) =>
          sections.map((section) =>
            section.localId === sectionLocalId ? updater(section) : section,
          ),
        );
      },

      updateComponent(
        sectionLocalId: string,
        componentLocalId: string,
        updater: (component: LocalComponent) => LocalComponent,
      ) {
        mutateSections((sections) =>
          sections.map((section) =>
            section.localId === sectionLocalId
              ? {
                  ...section,
                  components: section.components.map((component) =>
                    component.localId === componentLocalId ? updater(component) : component,
                  ),
                }
              : section,
          ),
        );
      },

      updateComponentProp(
        sectionLocalId: string,
        componentLocalId: string,
        propKey: string,
        value: unknown,
      ) {
        api.updateComponent(sectionLocalId, componentLocalId, (current) =>
          withProp(current, propKey, value),
        );
      },

      /** Schreibt Design-Felder auf Seite, Section oder Komponente. */
      updateStyle(target: Selection, patch: Partial<StyleProps>) {
        if (target.kind === "page") {
          mutate((prev) => ({ ...prev, style: applyStylePatch(prev.style, patch) }));
          return;
        }
        if (target.kind === "section") {
          api.updateSection(target.sectionId, (section) => ({
            ...section,
            style: applyStylePatch(section.style, patch),
          }));
          return;
        }
        api.updateComponent(target.sectionId, target.componentId, (component) => ({
          ...component,
          style: applyStylePatch(component.style, patch),
        }));
      },

      /** Gibt die localId der neuen Section zurück, damit der Aufrufer sie selektieren kann. */
      addSection(atIndex?: number): string {
        const newLocalId = localId("section");
        mutate((prev) => {
          const section: LocalSection = {
            ...emptySection(`Section ${prev.sections.length + 1}`),
            localId: newLocalId,
          };
          const sections = [...prev.sections];
          sections.splice(atIndex ?? sections.length, 0, section);
          return { ...prev, sections };
        });
        return newLocalId;
      },

      removeSection(sectionLocalId: string) {
        mutateSections((sections) =>
          sections.filter((section) => section.localId !== sectionLocalId),
        );
      },

      duplicateSection(sectionLocalId: string) {
        mutateSections((sections) => {
          const index = sections.findIndex((section) => section.localId === sectionLocalId);
          if (index < 0) return sections;
          const source = sections[index];
          const copy: LocalSection = {
            ...source,
            id: -1,
            stableId: crypto.randomUUID(),
            localId: localId("section"),
            name: source.name ? `${source.name} (Kopie)` : null,
            components: source.components.map(cloneComponent),
          };
          const next = [...sections];
          next.splice(index + 1, 0, copy);
          return next;
        });
      },

      moveSection(fromIndex: number, toIndex: number) {
        mutateSections((sections) => reorder(sections, fromIndex, toIndex));
      },

      addComponent(sectionLocalId: string, componentKey: string, atIndex?: number): string {
        const selected = availableComponents.find((item) => item.key === componentKey);
        const newLocalId = localId("component");

        // Eine neu platzierte Komponente friert die Defaults als
        // Instanz-Props ein (bisheriges Verhalten). Sollen spätere Änderungen
        // an `default_props` auch neue Instanzen erreichen, muss hier `{}`
        // stehen — dann verlieren aber Komponenten ohne DB-Defaults ihre
        // Registry-Defaults.
        const defaults = resolveDefaultProps(componentKey, availableComponents);

        mutateSections((sections) =>
          sections.map((section) => {
            if (section.localId !== sectionLocalId) return section;
            const component: LocalComponent = {
              id: -1,
              stableId: crypto.randomUUID(),
              localId: newLocalId,
              componentId: null,
              componentPropsId: null,
              sortOrder: section.components.length,
              componentKey,
              componentName: selected?.name ?? componentKey,
              componentRenderMode: selected?.renderMode ?? "registry",
              componentTemplateHtml: selected?.templateHtml ?? null,
              componentSourceCode: selected?.sourceCode ?? null,
              css: null,
              mobileCss: null,
              customCss: null,
              customCssMobile: null,
              width: null,
              widthMobile: null,
              height: null,
              heightMobile: null,
              align: null,
              mobileAlign: null,
              props: defaults,
              instanceProps: { ...defaults },
            };
            const components = [...section.components];
            components.splice(atIndex ?? components.length, 0, component);
            return { ...section, components };
          }),
        );

        return newLocalId;
      },

      removeComponent(sectionLocalId: string, componentLocalId: string) {
        api.updateSectionComponents(sectionLocalId, (components) =>
          components.filter((component) => component.localId !== componentLocalId),
        );
      },

      duplicateComponent(sectionLocalId: string, componentLocalId: string) {
        api.updateSectionComponents(sectionLocalId, (components) => {
          const index = components.findIndex((c) => c.localId === componentLocalId);
          if (index < 0) return components;
          const next = [...components];
          next.splice(index + 1, 0, cloneComponent(components[index]));
          return next;
        });
      },

      updateSectionComponents(
        sectionLocalId: string,
        updater: (components: LocalComponent[]) => LocalComponent[],
      ) {
        mutateSections((sections) =>
          sections.map((section) =>
            section.localId === sectionLocalId
              ? { ...section, components: updater(section.components) }
              : section,
          ),
        );
      },

      moveComponent(
        fromSectionId: string,
        componentLocalId: string,
        toSectionId: string,
        toIndex: number,
      ) {
        mutateSections((sections) =>
          moveComponentInSections(
            sections,
            fromSectionId,
            componentLocalId,
            toSectionId,
            toIndex,
          ),
        );
      },
    }),
    [availableComponents, mutate, mutateSections],
  );

  return { page, dirty: page !== savedPage, markSaved: setSavedPage, ...api };
}
