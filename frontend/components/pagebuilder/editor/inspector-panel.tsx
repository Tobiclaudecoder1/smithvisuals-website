"use client";

import { useMemo } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SpacingTokenSelect } from "@/components/pagebuilder/editor/spacing-token-select";
import { useMediaPicker } from "@/components/admin/media/use-media-picker";
import { getPropsClassName } from "@/lib/page-builder/runtime-html";
import {
  EMPTY_STYLE,
  resolveInherited,
  type StyleProps,
} from "@/lib/page-builder/style-props";
import type { EditorAvailableComponent } from "@/lib/page-builder/types";
import { Image as ImageIcon, MousePointerSquareDashed } from "lucide-react";
import {
  extractBgCssProp,
  setBgCssProp,
  toInputValue,
  toNullableNumber,
  type LocalComponent,
  type LocalPage,
  type LocalSection,
  type Selection,
} from "./editor-utils";
import PropFields from "@/components/admin/props/prop-fields";
import StyleEditor, { Group } from "./style-editor";
import { getComponentDisplayName, getComponentPropsSchema, resolveDefaultProps } from "./use-builder-page";

const INPUT = "h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs";
const LABEL = "text-xs font-medium text-muted-foreground";

type InspectorPanelProps = {
  page: LocalPage;
  selection: Selection | null;
  availableComponents: EditorAvailableComponent[];
  updatePageField: <K extends keyof LocalPage>(key: K, value: LocalPage[K]) => void;
  updateSection: (sectionLocalId: string, updater: (section: LocalSection) => LocalSection) => void;
  updateComponent: (
    sectionLocalId: string,
    componentLocalId: string,
    updater: (component: LocalComponent) => LocalComponent,
  ) => void;
  updateComponentProp: (
    sectionLocalId: string,
    componentLocalId: string,
    propKey: string,
    value: unknown,
  ) => void;
  updateStyle: (target: Selection, patch: Partial<StyleProps>) => void;
};

export default function InspectorPanel(props: InspectorPanelProps) {
  const { page, selection } = props;

  if (!selection) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 px-4 py-10 text-center">
        <MousePointerSquareDashed className="h-6 w-6 text-muted-foreground/50" />
        <p className="text-xs text-muted-foreground">
          Element in der Vorschau oder der Struktur anklicken.
        </p>
      </div>
    );
  }

  // Vererbungskette für die Anzeige: Komponente erbt von Section, Section von Seite.
  const onStyleChange = (patch: Partial<StyleProps>) => props.updateStyle(selection, patch);

  if (selection.kind === "page") {
    return (
      <PageInspector
        page={page}
        updatePageField={props.updatePageField}
        onStyleChange={onStyleChange}
      />
    );
  }

  const section = page.sections.find((item) => item.localId === selection.sectionId);
  if (!section) return null;

  if (selection.kind === "section") {
    return (
      <SectionInspector
        section={section}
        updateSection={props.updateSection}
        inheritedStyle={resolveInherited([page.style ?? EMPTY_STYLE])}
        onStyleChange={onStyleChange}
      />
    );
  }

  const component = section.components.find((item) => item.localId === selection.componentId);
  if (!component) return null;

  return (
    <ComponentInspector
      section={section}
      component={component}
      availableComponents={props.availableComponents}
      updateComponent={props.updateComponent}
      updateComponentProp={props.updateComponentProp}
      inheritedStyle={resolveInherited([page.style ?? EMPTY_STYLE, section.style ?? EMPTY_STYLE])}
      onStyleChange={onStyleChange}
    />
  );
}

// ── Page ────────────────────────────────────────────────────────────────────

function PageInspector({
  page,
  updatePageField,
  onStyleChange,
}: Pick<InspectorPanelProps, "page" | "updatePageField"> & {
  onStyleChange: (patch: Partial<StyleProps>) => void;
}) {
  return (
    <Tabs defaultValue="page">
      <TabsList className="w-full">
        <TabsTrigger className="flex-1" value="page">
          Seite
        </TabsTrigger>
        <TabsTrigger className="flex-1" value="design">
          Design
        </TabsTrigger>
      </TabsList>

      <TabsContent value="page" className="space-y-3">
      <Field label="Titel">
        <input
          className={INPUT}
          value={page.title ?? ""}
          onChange={(event) => updatePageField("title", event.target.value)}
        />
      </Field>
      <Field label="Status">
        <select
          className={INPUT}
          value={page.status}
          onChange={(event) =>
            updatePageField("status", event.target.value as "draft" | "published")
          }
        >
          <option value="draft">Entwurf</option>
          <option value="published">Veröffentlicht</option>
        </select>
      </Field>
      <Group label="Breite">
        <div className="grid grid-cols-2 gap-2">
          <SpacingTokenSelect
            label="Max. Breite"
            value={page.maxWidth}
            onChange={(val) => updatePageField("maxWidth", toNullableNumber(val))}
          />
          <SpacingTokenSelect
            label="Max. Breite mobil"
            value={page.maxWidthMobile}
            onChange={(val) => updatePageField("maxWidthMobile", toNullableNumber(val))}
          />
          <SpacingTokenSelect
            label="Innenabstand X"
            value={page.gutterX}
            onChange={(val) => updatePageField("gutterX", toNullableNumber(val))}
          />
          <SpacingTokenSelect
            label="Innenabstand X mobil"
            value={page.gutterXMobile}
            onChange={(val) => updatePageField("gutterXMobile", toNullableNumber(val))}
          />
        </div>
      </Group>
      <Group label="Eigenes CSS" defaultOpen={false}>
        <textarea
          className="min-h-24 w-full rounded-md border border-input bg-background px-2.5 py-2 font-mono text-xs"
          value={page.css ?? ""}
          onChange={(event) => updatePageField("css", event.target.value || null)}
        />
      </Group>
      </TabsContent>

      <TabsContent value="design">
        {/* Die Seite ist die Wurzel — es gibt nichts, von dem sie erben könnte. */}
        <StyleEditor
          value={page.style ?? EMPTY_STYLE}
          inherited={EMPTY_STYLE}
          onChange={onStyleChange}
        />
      </TabsContent>
    </Tabs>
  );
}

// ── Section ─────────────────────────────────────────────────────────────────

function SectionInspector({
  section,
  updateSection,
  inheritedStyle,
  onStyleChange,
}: {
  section: LocalSection;
  updateSection: InspectorPanelProps["updateSection"];
  inheritedStyle: StyleProps;
  onStyleChange: (patch: Partial<StyleProps>) => void;
}) {
  const mediaPicker = useMediaPicker();
  const set = <K extends keyof LocalSection>(key: K, value: LocalSection[K]) =>
    updateSection(section.localId, (current) => ({ ...current, [key]: value }));

  return (
    <Tabs defaultValue="layout">
      <TabsList className="w-full">
        <TabsTrigger className="flex-1" value="layout">
          Layout
        </TabsTrigger>
        <TabsTrigger className="flex-1" value="style">
          Stil
        </TabsTrigger>
        <TabsTrigger className="flex-1" value="design">
          Design
        </TabsTrigger>
        <TabsTrigger className="flex-1" value="advanced">
          Erweitert
        </TabsTrigger>
      </TabsList>

      <TabsContent value="design">
        <StyleEditor
          value={section.style ?? EMPTY_STYLE}
          inherited={inheritedStyle}
          onChange={onStyleChange}
        />
      </TabsContent>

      <TabsContent value="layout" className="space-y-3">
        <Field label="Name">
          <input
            className={INPUT}
            value={section.name ?? ""}
            onChange={(event) => set("name", event.target.value)}
          />
        </Field>

        <Field label="Anordnung">
          <select
            className={INPUT}
            value={section.display ?? "block"}
            onChange={(event) => set("display", event.target.value)}
          >
            <option value="block">Standard (Block)</option>
            <option value="flex">Flexbox</option>
            <option value="grid">Grid</option>
          </select>
        </Field>

        {section.display === "flex" ? (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Richtung">
                <select
                  className={INPUT}
                  value={section.flexDirection ?? ""}
                  onChange={(event) => set("flexDirection", event.target.value || undefined)}
                >
                  {["", "row", "column", "row-reverse", "column-reverse"].map((value) => (
                    <option key={value} value={value}>
                      {value || "—"}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Umbruch">
                <select
                  className={INPUT}
                  value={section.flexWrap ?? ""}
                  onChange={(event) => set("flexWrap", event.target.value || undefined)}
                >
                  {["", "nowrap", "wrap"].map((value) => (
                    <option key={value} value={value}>
                      {value || "—"}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Horizontal">
                <select
                  className={INPUT}
                  value={section.flexJustify ?? ""}
                  onChange={(event) => set("flexJustify", event.target.value || undefined)}
                >
                  {[
                    "",
                    "flex-start",
                    "center",
                    "flex-end",
                    "space-between",
                    "space-around",
                    "space-evenly",
                  ].map((value) => (
                    <option key={value} value={value}>
                      {value || "—"}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Vertikal">
                <select
                  className={INPUT}
                  value={section.flexAlign ?? ""}
                  onChange={(event) => set("flexAlign", event.target.value || undefined)}
                >
                  {["", "flex-start", "center", "flex-end", "stretch", "baseline"].map((value) => (
                    <option key={value} value={value}>
                      {value || "—"}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <SpacingTokenSelect
              label="Abstand (gap)"
              value={section.gap}
              onChange={(val) => set("gap", toNullableNumber(val))}
            />
          </div>
        ) : null}

        {section.display === "grid" ? (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <Field label="Spalten">
                <input
                  type="number"
                  min={1}
                  max={12}
                  className={INPUT}
                  value={toInputValue(section.gridCols)}
                  onChange={(event) => set("gridCols", toNullableNumber(event.target.value))}
                />
              </Field>
              <Field label="Reihen (optional)">
                <input
                  type="number"
                  min={1}
                  className={INPUT}
                  value={toInputValue(section.gridRows)}
                  onChange={(event) => set("gridRows", toNullableNumber(event.target.value))}
                />
              </Field>
            </div>
            <SpacingTokenSelect
              label="Abstand (gap)"
              value={section.gap}
              onChange={(val) => set("gap", toNullableNumber(val))}
            />
          </div>
        ) : null}

        <Group label="Abstände">
          <div className="grid grid-cols-2 gap-2">
            <SpacingTokenSelect
              label="Padding X"
              value={section.paddingX}
              onChange={(val) => set("paddingX", toNullableNumber(val))}
            />
            <SpacingTokenSelect
              label="Padding X mobil"
              value={section.paddingXMobile}
              onChange={(val) => set("paddingXMobile", toNullableNumber(val))}
            />
            <SpacingTokenSelect
              label="Padding Y"
              value={section.paddingY}
              onChange={(val) => set("paddingY", toNullableNumber(val))}
            />
            <SpacingTokenSelect
              label="Padding Y mobil"
              value={section.paddingYMobile}
              onChange={(val) => set("paddingYMobile", toNullableNumber(val))}
            />
            <SpacingTokenSelect
              label="Min. Höhe"
              value={section.minHeight}
              onChange={(val) => set("minHeight", toNullableNumber(val))}
            />
            <SpacingTokenSelect
              label="Min. Höhe mobil"
              value={section.minHeightMobile}
              onChange={(val) => set("minHeightMobile", toNullableNumber(val))}
            />
          </div>
        </Group>

        <Group label="Breite" defaultOpen={false}>
          <div className="grid grid-cols-2 gap-2">
            <SpacingTokenSelect
              label="Max. Breite"
              value={section.maxWidth}
              onChange={(val) => set("maxWidth", toNullableNumber(val))}
            />
            <SpacingTokenSelect
              label="Max. Breite mobil"
              value={section.maxWidthMobile}
              onChange={(val) => set("maxWidthMobile", toNullableNumber(val))}
            />
          </div>
        </Group>
      </TabsContent>

      <TabsContent value="style" className="space-y-3">
        <Field label="Hintergrundfarbe">
          <div className="flex gap-1.5">
            <input
              type="color"
              className="h-9 w-10 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1"
              value={section.backgroundColor?.startsWith("#") ? section.backgroundColor : "#ffffff"}
              onChange={(event) => set("backgroundColor", event.target.value || null)}
            />
            <input
              className={INPUT}
              placeholder="#ffffff"
              value={section.backgroundColor ?? ""}
              onChange={(event) => set("backgroundColor", event.target.value || null)}
            />
          </div>
        </Field>

        <Field label="Hintergrundbild">
          <div className="flex gap-1.5">
            <input
              className={INPUT}
              value={section.backgroundImageUrl ?? ""}
              onChange={(event) => set("backgroundImageUrl", event.target.value || null)}
            />
            <button
              type="button"
              title="Aus Mediathek wählen"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-input text-muted-foreground transition-colors hover:text-foreground"
              onClick={() =>
                mediaPicker.open({ onSelect: (url) => set("backgroundImageUrl", url) })
              }
            >
              <ImageIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        </Field>

        {section.backgroundImageUrl ? (
          <div className="grid grid-cols-2 gap-2">
            <Field label="Position">
              <select
                className={INPUT}
                value={extractBgCssProp(section.css, "background-position") ?? "center"}
                onChange={(event) =>
                  updateSection(section.localId, (current) => ({
                    ...current,
                    css: setBgCssProp(current.css, "background-position", event.target.value),
                  }))
                }
              >
                {["center", "top", "bottom", "left", "right"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Größe">
              <select
                className={INPUT}
                value={extractBgCssProp(section.css, "background-size") ?? "cover"}
                onChange={(event) =>
                  updateSection(section.localId, (current) => ({
                    ...current,
                    css: setBgCssProp(current.css, "background-size", event.target.value),
                  }))
                }
              >
                {["cover", "contain", "auto"].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        ) : null}

        <Group label="Rahmen & Effekte" defaultOpen={false}>
          <div className="grid grid-cols-2 gap-2">
            <Field label="Rahmenbreite">
              <select
                className={INPUT}
                value={String(section.borderWidth ?? 0)}
                onChange={(event) =>
                  set("borderWidth", event.target.value ? Number(event.target.value) : null)
                }
              >
                {[0, 1, 2, 4, 8].map((value) => (
                  <option key={value} value={value}>
                    {value}px
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Rahmenfarbe">
              <div className="flex gap-1.5">
                <input
                  type="color"
                  className="h-9 w-9 shrink-0 cursor-pointer rounded-md border border-input bg-background p-1"
                  value={section.borderColor?.startsWith("#") ? section.borderColor : "#000000"}
                  onChange={(event) => set("borderColor", event.target.value || null)}
                />
                <input
                  className={INPUT}
                  placeholder="#000000"
                  value={section.borderColor ?? ""}
                  onChange={(event) => set("borderColor", event.target.value || null)}
                />
              </div>
            </Field>
          </div>

          <Field label="Eckenradius">
            <select
              className={INPUT}
              value={String(section.borderRadius ?? 0)}
              onChange={(event) =>
                set("borderRadius", event.target.value ? Number(event.target.value) : null)
              }
            >
              {[0, 4, 8, 12, 16, 24, 48].map((value) => (
                <option key={value} value={value}>
                  {value}px
                </option>
              ))}
              <option value="9999">Pill (9999px)</option>
            </select>
          </Field>

          <Field label="Schatten">
            <select
              className={INPUT}
              value={section.shadow ?? "none"}
              onChange={(event) =>
                set("shadow", event.target.value === "none" ? null : event.target.value)
              }
            >
              <option value="none">Keiner</option>
              <option value="sm">Klein</option>
              <option value="md">Mittel</option>
              <option value="lg">Groß</option>
              <option value="xl">Sehr groß</option>
              <option value="2xl">2XL</option>
              <option value="inner">Innen</option>
            </select>
          </Field>

          <Field label={`Deckkraft: ${Math.round((section.opacity ?? 1) * 100)}%`}>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              className="w-full"
              value={section.opacity ?? 1}
              onChange={(event) => set("opacity", Number(event.target.value))}
            />
          </Field>

          <div className="grid grid-cols-2 gap-2">
            <Field label="Überlauf">
              <select
                className={INPUT}
                value={section.overflow ?? "visible"}
                onChange={(event) =>
                  set("overflow", event.target.value === "visible" ? null : event.target.value)
                }
              >
                <option value="visible">sichtbar</option>
                <option value="hidden">versteckt</option>
                <option value="scroll">scrollen</option>
                <option value="auto">automatisch</option>
              </select>
            </Field>
            <Field label="Z-Index">
              <input
                type="number"
                className={INPUT}
                placeholder="—"
                value={section.zIndex ?? ""}
                onChange={(event) =>
                  set("zIndex", event.target.value !== "" ? Number(event.target.value) : null)
                }
              />
            </Field>
          </div>
        </Group>
      </TabsContent>

      <TabsContent value="advanced" className="space-y-3">
        <Field label="Section-CSS">
          <textarea
            className="min-h-20 w-full rounded-md border border-input bg-background px-2.5 py-2 font-mono text-xs"
            value={section.css ?? ""}
            onChange={(event) => set("css", event.target.value || null)}
          />
        </Field>
        <Field label="Section-CSS (mobil)">
          <textarea
            className="min-h-20 w-full rounded-md border border-input bg-background px-2.5 py-2 font-mono text-xs"
            value={section.mobileCss ?? ""}
            onChange={(event) => set("mobileCss", event.target.value || null)}
          />
        </Field>
      </TabsContent>
    </Tabs>
  );
}

// ── Component ───────────────────────────────────────────────────────────────

function ComponentInspector({
  section,
  component,
  availableComponents,
  updateComponent,
  updateComponentProp,
  inheritedStyle,
  onStyleChange,
}: {
  section: LocalSection;
  component: LocalComponent;
  availableComponents: EditorAvailableComponent[];
  updateComponent: InspectorPanelProps["updateComponent"];
  updateComponentProp: InspectorPanelProps["updateComponentProp"];
  inheritedStyle: StyleProps;
  onStyleChange: (patch: Partial<StyleProps>) => void;
}) {
  const schema = useMemo(
    () => getComponentPropsSchema(component, availableComponents),
    [component, availableComponents],
  );
  const set = <K extends keyof LocalComponent>(key: K, value: LocalComponent[K]) =>
    updateComponent(section.localId, component.localId, (current) => ({
      ...current,
      [key]: value,
    }));

  return (
    <Tabs defaultValue="content">
      <div className="mb-2 truncate text-sm font-semibold">
        {getComponentDisplayName(component, availableComponents)}
      </div>
      <TabsList className="w-full">
        <TabsTrigger className="flex-1" value="content">
          Inhalt
        </TabsTrigger>
        <TabsTrigger className="flex-1" value="layout">
          Layout
        </TabsTrigger>
        <TabsTrigger className="flex-1" value="design">
          Design
        </TabsTrigger>
        <TabsTrigger className="flex-1" value="advanced">
          Erweitert
        </TabsTrigger>
      </TabsList>

      <TabsContent value="design">
        <StyleEditor
          value={component.style ?? EMPTY_STYLE}
          inherited={inheritedStyle}
          onChange={onStyleChange}
        />
      </TabsContent>

      <TabsContent value="content" className="space-y-2.5">
        {/* localId als React-Key: sonst behält beim Wechsel auf eine Komponente
            desselben Typs jedes Feld seine Instanz — inklusive des lokalen
            Zahlen-/JSON-Entwurfs, der dann in der anderen Komponente landet.
            `flat`-Gruppen, Sortierung und der Erweitert-Block stecken im
            Renderer, damit sie nicht pro Aufrufer auseinanderlaufen. */}
        <PropFields
          key={component.localId}
          schema={schema}
          values={component.props}
          onChange={(propKey, value) =>
            updateComponentProp(section.localId, component.localId, propKey, value)
          }
        />
      </TabsContent>

      <TabsContent value="layout" className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <Field label="Breite">
            <input
              className={INPUT}
              value={toInputValue(component.width)}
              onChange={(event) => set("width", toNullableNumber(event.target.value))}
            />
          </Field>
          <Field label="Breite mobil">
            <input
              className={INPUT}
              value={toInputValue(component.widthMobile)}
              onChange={(event) => set("widthMobile", toNullableNumber(event.target.value))}
            />
          </Field>
          <Field label="Höhe">
            <input
              className={INPUT}
              value={toInputValue(component.height)}
              onChange={(event) => set("height", toNullableNumber(event.target.value))}
            />
          </Field>
          <Field label="Höhe mobil">
            <input
              className={INPUT}
              value={toInputValue(component.heightMobile)}
              onChange={(event) => set("heightMobile", toNullableNumber(event.target.value))}
            />
          </Field>
          <Field label="Ausrichtung">
            <select
              className={INPUT}
              value={component.align ?? ""}
              onChange={(event) => set("align", event.target.value || null)}
            >
              <option value="">—</option>
              <option value="left">links</option>
              <option value="center">zentriert</option>
              <option value="right">rechts</option>
            </select>
          </Field>
          <Field label="Ausrichtung mobil">
            <select
              className={INPUT}
              value={component.mobileAlign ?? ""}
              onChange={(event) => set("mobileAlign", event.target.value || null)}
            >
              <option value="">—</option>
              <option value="left">links</option>
              <option value="center">zentriert</option>
              <option value="right">rechts</option>
            </select>
          </Field>
        </div>

        <Field label="Tailwind-Klassen (Wrapper)">
          <input
            className={INPUT}
            placeholder="z. B. bg-red-500 text-white p-4 rounded-xl"
            value={getPropsClassName(component.props) ?? ""}
            onChange={(event) =>
              updateComponentProp(
                section.localId,
                component.localId,
                "className",
                event.target.value,
              )
            }
          />
        </Field>
      </TabsContent>

      <TabsContent value="advanced" className="space-y-3">
        <Field label="Komponenten-Typ">
          <select
            className={INPUT}
            value={component.componentKey}
            onChange={(event) => {
              const nextKey = event.target.value;
              const selected = availableComponents.find((item) => item.key === nextKey);
              updateComponent(section.localId, component.localId, (current) => ({
                ...current,
                componentKey: nextKey,
                componentName: selected?.name ?? nextKey,
                componentRenderMode: selected?.renderMode ?? "registry",
                componentTemplateHtml: selected?.templateHtml ?? null,
                componentSourceCode: selected?.sourceCode ?? null,
                props: resolveDefaultProps(nextKey, availableComponents),
                // Overrides des alten Typs mitziehen wäre Datenmüll — sie
                // gehören zu Feldern, die es jetzt nicht mehr gibt.
                // Der Typwechsel friert die Defaults als Instanz-Props
                // ein, genau wie das Platzieren einer neuen Komponente
                // (use-builder-page.ts addComponent). `{}` wäre hier *nicht*
                // richtig: der Lesepfad mischt nur die DB-Spalte
                // `components.default_props` dazu (repository.ts mapComponent),
                // nie die Registry-Defaults — Komponenten ohne DB-Defaults
                // stünden nach dem Reload leer da.
                instanceProps: resolveDefaultProps(nextKey, availableComponents),
              }));
            }}
          >
            {availableComponents.map((available) => (
              <option key={available.id} value={available.key}>
                {available.name ?? available.key}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-muted-foreground">
            Achtung: Wechsel setzt alle Inhalte auf die Standardwerte zurück.
          </span>
        </Field>
        <Field label="Komponenten-CSS">
          <textarea
            className="min-h-20 w-full rounded-md border border-input bg-background px-2.5 py-2 font-mono text-xs"
            value={component.css ?? ""}
            onChange={(event) => set("css", event.target.value || null)}
          />
        </Field>
        <Field label="Komponenten-CSS (mobil)">
          <textarea
            className="min-h-20 w-full rounded-md border border-input bg-background px-2.5 py-2 font-mono text-xs"
            value={component.mobileCss ?? ""}
            onChange={(event) => set("mobileCss", event.target.value || null)}
          />
        </Field>
        <Field label="Custom CSS (gescopt)">
          <textarea
            className="min-h-20 w-full rounded-md border border-input bg-background px-2.5 py-2 font-mono text-xs"
            placeholder="z. B. background: #111; color: white;"
            value={component.customCss ?? ""}
            onChange={(event) => set("customCss", event.target.value || null)}
          />
        </Field>
        <Field label="Custom CSS mobil (gescopt)">
          <textarea
            className="min-h-20 w-full rounded-md border border-input bg-background px-2.5 py-2 font-mono text-xs"
            value={component.customCssMobile ?? ""}
            onChange={(event) => set("customCssMobile", event.target.value || null)}
          />
        </Field>
      </TabsContent>
    </Tabs>
  );
}

// ── Shared bits ─────────────────────────────────────────────────────────────

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="grid gap-1">
      <span className={LABEL}>{label}</span>
      {children}
    </label>
  );
}
