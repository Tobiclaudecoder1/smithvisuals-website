"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { renderBuilderComponent } from "@/components/pagebuilder/shared/component-registry";
import { saveBuilderPageRequest } from "@/lib/page-builder/api/client";
import { getPropsClassName } from "@/lib/page-builder/runtime-html";
import { builderComponentScopeId, sanitizeCustomCssDeclarations } from "@/lib/page-builder/runtime-css";
import { styleToCssVars, type StyleProps } from "@/lib/page-builder/style-props";
import type {
  EditorAvailableComponent,
  EditorPageData,
  SavePagePayload,
} from "@/lib/page-builder/types";
import { cn } from "@/lib/utils";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Loader2,
  Monitor,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import ComponentPickerDialog from "./component-picker-dialog";
import DockPanel, { DEFAULT_DOCK, type DockState } from "./dock-panel";
import {
  previewStyle,
  sameSelection,
  type LocalComponent,
  type LocalSection,
  type PreviewMode,
  type Selection,
} from "./editor-utils";
import InspectorPanel from "./inspector-panel";
import OutlinePanel from "./outline-panel";
import { useBuilderPage } from "./use-builder-page";

const PREFS_KEY = "builder-editor:prefs:v2";

/**
 * Design-Variablen unter die bestehenden Preview-Styles legen. Gesetzte
 * Preview-Werte gewinnen, `undefined`-Einträge dürfen die Variablen nicht
 * überschreiben (React würde die Property sonst entfernen).
 *
 * `heading` und `hover` fehlen in der Vorschau — dafür braucht es
 * verschachtelte Regeln, die nur `styleToNestedRules()` im Runtime-CSS liefert.
 */
function withStyleVars(
  style: StyleProps | undefined,
  base: CSSProperties,
  previewMode: PreviewMode,
): CSSProperties {
  const current = style ?? {};
  return {
    ...styleToCssVars(current),
    // Mobil-Felder auf die Desktop-Keys mappen — im Runtime-CSS macht das die
    // spätere @media-Regel, hier der spätere Spread. Ohne das wären die drei
    // „(mobil)"-Regler im Design-Tab in der Mobil-Vorschau wirkungslos.
    ...(previewMode === "mobile"
      ? styleToCssVars({
          paddingX: current.paddingXMobile,
          paddingY: current.paddingYMobile,
          marginY: current.marginYMobile,
        })
      : {}),
    // `null` zählt wie „nicht gesetzt" — component.align & Co. sind nullable.
    ...Object.fromEntries(Object.entries(base).filter(([, value]) => value != null)),
  };
}

type Prefs = {
  previewMode: PreviewMode;
  outline: DockState;
  inspector: DockState;
};

const DEFAULT_PREFS: Prefs = {
  previewMode: "desktop",
  outline: { ...DEFAULT_DOCK, w: 260 },
  inspector: { ...DEFAULT_DOCK, w: 340, x: 640 },
};

type BuilderEditorProps = {
  slug: string;
  initialPage: EditorPageData;
  availableComponents: EditorAvailableComponent[];
  mode?: string;
};

export default function BuilderEditor({
  slug,
  initialPage,
  availableComponents,
  mode,
}: BuilderEditorProps) {
  const builder = useBuilderPage(initialPage, availableComponents);
  const { page } = builder;

  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  const [selection, setSelection] = useState<Selection | null>({ kind: "page" });
  const [isSaving, setIsSaving] = useState(false);
  const savingRef = useRef(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [pickerFor, setPickerFor] = useState<string | null>(null);

  const canEdit = mode === "edit" || !mode;

  // Prefs erst nach der Hydration lesen — localStorage gibt es auf dem Server
  // nicht, ein Read im Initial-State erzeugt einen Hydration-Mismatch.
  useEffect(() => {
    const load = () => {
      if (typeof window === "undefined") return;
      const raw = window.localStorage.getItem(PREFS_KEY);
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw) as Partial<Prefs>;
        setPrefs({
          previewMode: parsed.previewMode === "mobile" ? "mobile" : "desktop",
          outline: { ...DEFAULT_PREFS.outline, ...parsed.outline },
          inspector: { ...DEFAULT_PREFS.inspector, ...parsed.inspector },
        });
      } catch {
        // Kaputte Prefs ignorieren, Defaults gewinnen.
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const onSave = useCallback(async () => {
    // Ref statt State: ⌘S kennt den Disabled-Zustand des Buttons nicht, zwei
    // schnelle Tastendrücke würden sonst zwei parallele POSTs auslösen.
    if (!canEdit || savingRef.current) return;
    savingRef.current = true;
    setIsSaving(true);
    setMessage(null);

    try {
      const payload: SavePagePayload = {
        locale: page.locale ?? "de",
        expectedRevision: page.revision ?? 0,
        title: page.title ?? slug,
        status: page.status,
        css: page.css,
        maxWidth: page.maxWidth,
        maxWidthMobile: page.maxWidthMobile,
        gutterX: page.gutterX,
        gutterXMobile: page.gutterXMobile,
        style: page.style,
        sections: page.sections.map((section, sectionIndex) => ({
          stableId: section.stableId,
          name: section.name,
          sortOrder: sectionIndex,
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
          display: section.display ?? null,
          flexDirection: section.flexDirection ?? null,
          flexWrap: section.flexWrap ?? null,
          flexJustify: section.flexJustify ?? null,
          flexAlign: section.flexAlign ?? null,
          gap: section.gap ?? null,
          gridCols: section.gridCols ?? null,
          gridRows: section.gridRows ?? null,
          borderWidth: section.borderWidth ?? null,
          borderColor: section.borderColor ?? null,
          borderRadius: section.borderRadius ?? null,
          shadow: section.shadow ?? null,
          opacity: section.opacity ?? null,
          overflow: section.overflow ?? null,
          zIndex: section.zIndex ?? null,
          style: section.style,
          components: section.components.map((component, componentIndex) => ({
            stableId: component.stableId,
            componentId: component.componentId,
            componentKey: component.componentKey,
            sortOrder: componentIndex,
            css: component.css,
            mobileCss: component.mobileCss,
            customCss: component.customCss,
            customCssMobile: component.customCssMobile,
            width: component.width,
            widthMobile: component.widthMobile,
            height: component.height,
            heightMobile: component.heightMobile,
            align: component.align,
            mobileAlign: component.mobileAlign,
            style: component.style,
            // Page Documents are self-contained: later registry-default changes
            // must never alter already authored content.
            instanceProps: component.props ?? {},
          })),
        })),
      };

      const result = await saveBuilderPageRequest(slug, payload);
      const persistedPage = { ...page, revision: result.revision };
      builder.updatePageField("revision", result.revision);
      // Genau den Stand als gespeichert markieren, aus dem der Payload gebaut
      // wurde — was während des Requests editiert wurde, bleibt „ungespeichert".
      builder.markSaved(persistedPage);
      setMessage({ type: "success", text: "Gespeichert." });
      window.setTimeout(() => setMessage(null), 2500);
    } catch (error) {
      setMessage({
        type: "error",
        text: error instanceof Error ? error.message : "Speichern fehlgeschlagen.",
      });
    } finally {
      savingRef.current = false;
      setIsSaving(false);
    }
  }, [builder, canEdit, page, slug]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void onSave();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onSave]);

  // Ungespeicherte Änderungen dürfen nicht still verloren gehen.
  useEffect(() => {
    if (!builder.dirty || !canEdit) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [builder.dirty, canEdit]);

  const pagePreviewStyle = useMemo(() => {
    const maxWidth = previewStyle(prefs.previewMode, page.maxWidth, page.maxWidthMobile);
    const paddingX = previewStyle(prefs.previewMode, page.gutterX, page.gutterXMobile);
    return withStyleVars(
      page.style,
      { maxWidth, paddingLeft: paddingX, paddingRight: paddingX },
      prefs.previewMode,
    );
  }, [
    page.gutterX,
    page.gutterXMobile,
    page.maxWidth,
    page.maxWidthMobile,
    page.style,
    prefs.previewMode,
  ]);

  function addComponentTo(sectionLocalId: string, componentKey: string) {
    const componentLocalId = builder.addComponent(sectionLocalId, componentKey);
    setSelection({ kind: "component", sectionId: sectionLocalId, componentId: componentLocalId });
  }

  /**
   * Beim Verschieben in eine andere Section muss die Auswahl mitwandern —
   * sonst zeigt sie auf ein Paar (Section A, Komponente X), das es nicht mehr
   * gibt, und der Inspector bleibt leer.
   */
  function moveComponent(
    fromSectionId: string,
    componentLocalId: string,
    toSectionId: string,
    toIndex: number,
  ) {
    builder.moveComponent(fromSectionId, componentLocalId, toSectionId, toIndex);
    if (fromSectionId === toSectionId) return;
    setSelection((prev) =>
      prev?.kind === "component" &&
      prev.sectionId === fromSectionId &&
      prev.componentId === componentLocalId
        ? { ...prev, sectionId: toSectionId }
        : prev,
    );
  }

  function removeSection(sectionLocalId: string) {
    builder.removeSection(sectionLocalId);
    setSelection((prev) =>
      prev && prev.kind !== "page" && prev.sectionId === sectionLocalId ? null : prev,
    );
  }

  function removeComponent(sectionLocalId: string, componentLocalId: string) {
    builder.removeComponent(sectionLocalId, componentLocalId);
    setSelection((prev) =>
      prev?.kind === "component" && prev.componentId === componentLocalId
        ? { kind: "section", sectionId: sectionLocalId }
        : prev,
    );
  }

  return (
    <div className="mx-auto w-full max-w-[1800px] px-4 py-4">

      {/* ── Toolbar ── */}
      <div className="sticky top-0 z-30 mb-3 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card/95 px-3 py-2 backdrop-blur supports-backdrop-filter:bg-card/80">
        <div className="min-w-0">
          <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
            Page Builder
          </p>
          <h1 className="truncate text-sm font-semibold">/{slug}</h1>
        </div>

        <div className="ml-auto flex items-center gap-1 rounded-lg border border-border/60 p-0.5">
          {(
            [
              ["desktop", Monitor, "Desktop"],
              ["mobile", Smartphone, "Mobil"],
            ] as const
          ).map(([value, Icon, title]) => (
            <button
              key={value}
              type="button"
              title={title}
              onClick={() => setPrefs((prev) => ({ ...prev, previewMode: value }))}
              className={cn(
                "flex h-7 w-8 items-center justify-center rounded-md transition-colors",
                prefs.previewMode === value
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>

        {message ? (
          <span
            className={cn(
              "flex items-center gap-1 text-xs",
              message.type === "success" ? "text-emerald-600" : "text-destructive",
            )}
          >
            {message.type === "success" ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
            {message.text}
          </span>
        ) : builder.dirty ? (
          <span className="text-xs text-muted-foreground">Ungespeichert</span>
        ) : null}

        {canEdit ? (
          <button
            type="button"
            onClick={onSave}
            disabled={isSaving}
            title="Speichern (⌘S)"
            className="flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity disabled:opacity-50"
          >
            {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
            Speichern
          </button>
        ) : null}
      </div>

      {/* ── Outline · Canvas · Inspector ── */}
      <div className="flex items-start gap-3">
        {canEdit ? (
          <DockPanel
            title="Struktur"
            side="left"
            state={prefs.outline}
            onChange={(outline) => setPrefs((prev) => ({ ...prev, outline }))}
          >
            <OutlinePanel
              sections={page.sections}
              availableComponents={availableComponents}
              selection={selection}
              onSelect={setSelection}
              onAddSection={() =>
                setSelection({ kind: "section", sectionId: builder.addSection() })
              }
              onAddComponent={setPickerFor}
              onDuplicateSection={builder.duplicateSection}
              onRemoveSection={removeSection}
              onDuplicateComponent={builder.duplicateComponent}
              onRemoveComponent={removeComponent}
              onMoveSection={builder.moveSection}
              onMoveComponent={moveComponent}
            />
          </DockPanel>
        ) : null}

        <section className="min-w-0 flex-1 rounded-xl border border-border bg-card p-3">
          <div
            className={cn(
              "mx-auto rounded-lg border border-border/60 bg-background transition-all",
              prefs.previewMode === "mobile" ? "max-w-[390px]" : "max-w-none",
            )}
          >
            <div className="mx-auto w-full py-4" style={pagePreviewStyle}>
              {page.sections.length === 0 ? (
                <div className="px-6 py-16 text-center">
                  <p className="text-sm text-muted-foreground">Diese Seite ist noch leer.</p>
                  {canEdit ? (
                    <button
                      type="button"
                      onClick={() =>
                        setSelection({ kind: "section", sectionId: builder.addSection() })
                      }
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs transition-colors hover:border-primary/60 hover:text-primary"
                    >
                      <Plus className="h-3.5 w-3.5" /> Erste Section anlegen
                    </button>
                  ) : null}
                </div>
              ) : null}

              {page.sections.map((section, sectionIndex) => (
                <CanvasSection
                  key={section.localId}
                  section={section}
                  sectionIndex={sectionIndex}
                  sectionCount={page.sections.length}
                  previewMode={prefs.previewMode}
                  selection={selection}
                  canEdit={canEdit}
                  onSelect={setSelection}
                  onMoveSection={builder.moveSection}
                  onDuplicateSection={builder.duplicateSection}
                  onRemoveSection={removeSection}
                  onAddComponent={() => setPickerFor(section.localId)}
                  onMoveComponent={moveComponent}
                  onDuplicateComponent={builder.duplicateComponent}
                  onRemoveComponent={removeComponent}
                />
              ))}
            </div>
          </div>
        </section>

        {canEdit ? (
          <DockPanel
            title="Eigenschaften"
            side="right"
            state={prefs.inspector}
            onChange={(inspector) => setPrefs((prev) => ({ ...prev, inspector }))}
          >
            <InspectorPanel
              page={page}
              selection={selection}
              availableComponents={availableComponents}
              updatePageField={builder.updatePageField}
              updateSection={builder.updateSection}
              updateComponent={builder.updateComponent}
              updateComponentProp={builder.updateComponentProp}
              updateStyle={builder.updateStyle}
            />
          </DockPanel>
        ) : null}
      </div>

      <ComponentPickerDialog
        open={pickerFor !== null}
        onOpenChange={(open) => setPickerFor(open ? pickerFor : null)}
        availableComponents={availableComponents}
        onPick={(componentKey) => {
          if (pickerFor) addComponentTo(pickerFor, componentKey);
        }}
      />
    </div>
  );
}

// ── Canvas ──────────────────────────────────────────────────────────────────

type CanvasSectionProps = {
  section: LocalSection;
  sectionIndex: number;
  sectionCount: number;
  previewMode: PreviewMode;
  selection: Selection | null;
  canEdit: boolean;
  onSelect: (selection: Selection) => void;
  onMoveSection: (from: number, to: number) => void;
  onDuplicateSection: (sectionLocalId: string) => void;
  onRemoveSection: (sectionLocalId: string) => void;
  onAddComponent: () => void;
  onMoveComponent: (
    fromSectionId: string,
    componentLocalId: string,
    toSectionId: string,
    toIndex: number,
  ) => void;
  onDuplicateComponent: (sectionLocalId: string, componentLocalId: string) => void;
  onRemoveComponent: (sectionLocalId: string, componentLocalId: string) => void;
};

function CanvasSection({
  section,
  sectionIndex,
  sectionCount,
  previewMode,
  selection,
  canEdit,
  onSelect,
  onMoveSection,
  onDuplicateSection,
  onRemoveSection,
  onAddComponent,
  onMoveComponent,
  onDuplicateComponent,
  onRemoveComponent,
}: CanvasSectionProps) {
  const selected = sameSelection(selection, { kind: "section", sectionId: section.localId });

  const style = withStyleVars(
    section.style,
    {
      minHeight: previewStyle(previewMode, section.minHeight, section.minHeightMobile),
      maxWidth: previewStyle(previewMode, section.maxWidth, section.maxWidthMobile),
      paddingTop: previewStyle(previewMode, section.paddingY, section.paddingYMobile),
      paddingBottom: previewStyle(previewMode, section.paddingY, section.paddingYMobile),
      paddingLeft: previewStyle(previewMode, section.paddingX, section.paddingXMobile),
      paddingRight: previewStyle(previewMode, section.paddingX, section.paddingXMobile),
      backgroundColor: section.backgroundColor ?? undefined,
      backgroundImage: section.backgroundImageUrl
        ? `url(${section.backgroundImageUrl})`
        : undefined,
      backgroundSize: section.backgroundImageUrl ? "cover" : undefined,
      backgroundPosition: section.backgroundImageUrl ? "center" : undefined,
    },
    previewMode,
  );

  return (
    <div
      className={cn(
        "group/section relative mb-3 rounded-lg outline-1 outline-offset-2 outline-dashed transition-colors",
        selected
          ? "outline-primary"
          : "outline-transparent hover:outline-border focus-within:outline-border",
      )}
      style={style}
      onClick={() => canEdit && onSelect({ kind: "section", sectionId: section.localId })}
    >
      {canEdit ? (
        <div className="absolute -top-3 left-2 z-10 flex items-center gap-0.5 rounded-lg border border-border bg-card px-1 py-0.5 opacity-0 shadow-sm transition-opacity group-hover/section:opacity-100 group-focus-within/section:opacity-100">
          <span className="px-1 text-[10px] font-medium text-muted-foreground">
            {section.name?.trim() || `Section ${sectionIndex + 1}`}
          </span>
          <CanvasAction
            title="Nach oben"
            disabled={sectionIndex === 0}
            onClick={() => onMoveSection(sectionIndex, sectionIndex - 1)}
          >
            <ArrowUp className="h-3 w-3" />
          </CanvasAction>
          <CanvasAction
            title="Nach unten"
            disabled={sectionIndex === sectionCount - 1}
            onClick={() => onMoveSection(sectionIndex, sectionIndex + 1)}
          >
            <ArrowDown className="h-3 w-3" />
          </CanvasAction>
          <CanvasAction title="Komponente hinzufügen" onClick={onAddComponent}>
            <Plus className="h-3 w-3" />
          </CanvasAction>
          <CanvasAction title="Duplizieren" onClick={() => onDuplicateSection(section.localId)}>
            <Copy className="h-3 w-3" />
          </CanvasAction>
          <CanvasAction
            title="Löschen"
            destructive
            onClick={() => onRemoveSection(section.localId)}
          >
            <Trash2 className="h-3 w-3" />
          </CanvasAction>
        </div>
      ) : null}

      {section.components.length === 0 && canEdit ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onAddComponent();
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-border px-4 py-8 text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          <Plus className="h-3.5 w-3.5" /> Komponente hinzufügen
        </button>
      ) : null}

      {section.components.map((component, componentIndex) => (
        <CanvasComponent
          key={component.localId}
          section={section}
          component={component}
          componentIndex={componentIndex}
          previewMode={previewMode}
          selection={selection}
          canEdit={canEdit}
          onSelect={onSelect}
          onMoveComponent={onMoveComponent}
          onDuplicateComponent={onDuplicateComponent}
          onRemoveComponent={onRemoveComponent}
        />
      ))}
    </div>
  );
}

function CanvasComponent({
  section,
  component,
  componentIndex,
  previewMode,
  selection,
  canEdit,
  onSelect,
  onMoveComponent,
  onDuplicateComponent,
  onRemoveComponent,
}: {
  section: LocalSection;
  component: LocalComponent;
  componentIndex: number;
  previewMode: PreviewMode;
  selection: Selection | null;
  canEdit: boolean;
  onSelect: (selection: Selection) => void;
  onMoveComponent: CanvasSectionProps["onMoveComponent"];
  onDuplicateComponent: CanvasSectionProps["onDuplicateComponent"];
  onRemoveComponent: CanvasSectionProps["onRemoveComponent"];
}) {
  const selected = sameSelection(selection, {
    kind: "component",
    sectionId: section.localId,
    componentId: component.localId,
  });

  const style = withStyleVars(
    component.style,
    {
      width: previewStyle(previewMode, component.width, component.widthMobile),
      minHeight: previewStyle(previewMode, component.height, component.heightMobile),
      textAlign: (previewMode === "mobile"
        ? (component.mobileAlign ?? component.align)
        : (component.align ?? component.mobileAlign)) as CSSProperties["textAlign"],
    },
    previewMode,
  );
  const scopeId = builderComponentScopeId(section.localId, component.localId, component.stableId);
  const customDeclarations = sanitizeCustomCssDeclarations(
    previewMode === "mobile"
      ? (component.customCssMobile || component.customCss)
      : component.customCss,
  );

  return (
    <div
      className={cn(
        "group/component relative rounded-md outline-1 outline-offset-1 outline-solid transition-colors",
        selected ? "outline-primary" : "outline-transparent hover:outline-primary/40",
        getPropsClassName(component.props),
      )}
      style={style}
      data-component-key={component.componentKey}
      data-builder-component={scopeId}
      onClick={(event) => {
        if (!canEdit) return;
        event.stopPropagation();
        onSelect({ kind: "component", sectionId: section.localId, componentId: component.localId });
      }}
    >
      {customDeclarations ? (
        <style>{`[data-builder-component="${scopeId}"]{${customDeclarations}}`}</style>
      ) : null}
      {canEdit ? (
        <div className="absolute right-1 top-1 z-10 flex items-center gap-0.5 rounded-lg border border-border bg-card px-1 py-0.5 opacity-0 shadow-sm transition-opacity group-hover/component:opacity-100 group-focus-within/component:opacity-100">
          <CanvasAction
            title="Nach oben"
            disabled={componentIndex === 0}
            onClick={() =>
              onMoveComponent(
                section.localId,
                component.localId,
                section.localId,
                componentIndex - 1,
              )
            }
          >
            <ArrowUp className="h-3 w-3" />
          </CanvasAction>
          <CanvasAction
            title="Nach unten"
            disabled={componentIndex === section.components.length - 1}
            onClick={() =>
              onMoveComponent(
                section.localId,
                component.localId,
                section.localId,
                componentIndex + 1,
              )
            }
          >
            <ArrowDown className="h-3 w-3" />
          </CanvasAction>
          <CanvasAction
            title="Duplizieren"
            onClick={() => onDuplicateComponent(section.localId, component.localId)}
          >
            <Copy className="h-3 w-3" />
          </CanvasAction>
          <CanvasAction
            title="Löschen"
            destructive
            onClick={() => onRemoveComponent(section.localId, component.localId)}
          >
            <Trash2 className="h-3 w-3" />
          </CanvasAction>
        </div>
      ) : null}

      {renderBuilderComponent(component.componentKey, component.props, {
        templateHtml: component.componentTemplateHtml,
      })}
    </div>
  );
}

function CanvasAction({
  title,
  onClick,
  disabled,
  destructive,
  children,
}: {
  title: string;
  onClick: () => void;
  disabled?: boolean;
  destructive?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex h-5 w-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-30",
        destructive ? "hover:text-destructive" : "hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
