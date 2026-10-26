import type { StyleProps } from "./style-props";

export type BuilderStatus = "draft" | "published";
export type ComponentRenderMode = "registry" | "html";
/**
 * Die Feldtypen — als Wert, nicht nur als Typ. Vorher stand dieselbe Liste
 * vierfach im Repo (Union hier, `ALLOWED_TYPES` in props-schema.ts,
 * `SUPPORTED_TYPES` und ein toter zweiter Typ im alten Prop-Editor). Wer beim
 * Erweitern eine vergaß, bekam ein still auf `text`/`json` zurückfallendes
 * Feld. Jetzt gibt es eine Liste, und die Union wird daraus abgeleitet.
 */
export const BUILDER_PROP_TYPES = [
  "text",
  "longtext",
  "html",
  "number",
  "boolean",
  "image",
  "image_list",
  "video",
  "text_list",
  "select",
  "link",
  "group",
  "repeater",
  "color",
  "json",
] as const;

export type BuilderPropType = (typeof BUILDER_PROP_TYPES)[number];

export type BuilderProps = Record<string, unknown>;

/**
 * Felder, die jeder Schema-Eintrag hat.
 *
 * `order` ist Pflicht für alles, was im Editor an einer bestimmten Stelle stehen
 * soll: `default_props_schema` ist jsonb, und Postgres sortiert jsonb-Keys nach
 * Länge und dann alphabetisch — die Schreibreihenfolge überlebt den Roundtrip
 * NICHT. Ohne `order` ist die Feldreihenfolge im Editor Zufall.
 *
 * `advanced` schiebt das Feld in den zugeklappten „Erweitert"-Block: technische
 * Werte (Anker-Links, Alt-Texte, Platzhalterzeilen), die editierbar bleiben
 * müssen, die Redaktion aber nicht im Weg stehen sollen.
 */
type PropSchemaCommon = {
  label?: string;
  description?: string;
  required?: boolean;
  /** Sortierung im Editor, aufsteigend. Ohne Wert ans Ende, alphabetisch. */
  order?: number;
  /** true → erscheint erst im aufgeklappten „Erweitert"-Block. */
  advanced?: boolean;
};

// Discriminated union — shape is determined by `type`.
// All variants include the common optional fields (description, required, defaultValue)
// so callers can access them without exhaustive narrowing.
export type PropSchemaEntry = PropSchemaCommon &
  (
    | {
        type: "text" | "longtext" | "html" | "number" | "boolean" | "image" | "video" | "json";
        defaultValue?: unknown;
      }
    | { type: "select"; options: Array<{ value: string; label: string }>; defaultValue?: string }
    | { type: "image_list"; defaultValue?: string[] }
    | { type: "text_list"; defaultValue?: string[] }
    | { type: "link"; defaultValue?: { href: string; label: string; newTab?: boolean } }
    | {
        type: "group";
        schema: BuilderPropsSchema;
        defaultValue?: unknown;
        /**
         * true → the group is presentation only: its sub-field values live at
         * the PARENT level (`values[fieldKey]`), not nested under the group key.
         * Editors must read and write them accordingly; nesting them anyway
         * writes props the component never reads.
         */
        flat?: boolean;
      }
    | {
        type: "repeater";
        itemSchema: BuilderPropsSchema;
        defaultValue?: unknown[];
        /** Feld-Key im Item, dessen Wert als Kopfzeile des Eintrags dient. */
        itemTitleKey?: string;
      }
    | { type: "color"; defaultValue?: string }
  );

export type BuilderPropsSchema = Record<string, PropSchemaEntry>;

export type BuilderComponent = {
  id: number;
  stableId?: string;             // uuid stable across saves (optional: new instances get one on save)
  componentId: number | null;
  componentPropsId: number | null; // kept for editor backward compat (always null in new schema)
  sortOrder: number | null;
  componentKey: string;
  componentName: string | null;
  componentRenderMode: ComponentRenderMode;
  componentTemplateHtml: string | null;
  componentSourceCode: string | null;
  css: string | null;
  mobileCss: string | null;
  /** Scoped CSS declarations for this block instance. */
  customCss?: string | null;
  customCssMobile?: string | null;
  width: number | null;
  widthMobile: number | null;
  height: number | null;
  heightMobile: number | null;
  align: string | null;
  mobileAlign: string | null;
  instanceProps?: BuilderProps;  // raw instance_props from DB (new schema; optional for new instances)
  props: BuilderProps;           // resolved props (defaultProps merged with instanceProps)
  style?: StyleProps;
};

export type BuilderSection = {
  id: number;
  stableId?: string;            // uuid stable across saves (optional: new sections get one on save)
  name: string | null;
  sortOrder: number | null;
  css: string | null;
  mobileCss: string | null;
  minHeight: number | null;
  minHeightMobile: number | null;
  maxWidth: number | null;
  maxWidthMobile: number | null;
  paddingX: number | null;
  paddingXMobile: number | null;
  paddingY: number | null;
  paddingYMobile: number | null;
  backgroundColor: string | null;
  backgroundImageUrl: string | null;
  display?: string;
  flexDirection?: string;
  flexWrap?: string;
  flexJustify?: string;
  flexAlign?: string;
  gap?: number | null;
  gridCols?: number | null;
  gridRows?: number | null;
  borderWidth?: number | null;
  borderColor?: string | null;
  borderRadius?: number | null;
  shadow?: string | null;
  opacity?: number | null;
  overflow?: string | null;
  zIndex?: number | null;
  style?: StyleProps;
  components: BuilderComponent[];
};

export type BuilderPage = {
  id: number;
  title: string | null;
  slug: string;
  status: BuilderStatus;
  css: string | null;
  maxWidth: number | null;
  maxWidthMobile: number | null;
  gutterX: number | null;
  gutterXMobile: number | null;
  style?: StyleProps;
  sections: BuilderSection[];
  locale?: string;
  revision?: number;
};

export type EditorPageData = BuilderPage;

export type EditorAvailableComponent = {
  id: number;
  key: string;
  name: string | null;
  path: string | null;
  renderMode: ComponentRenderMode;
  templateHtml: string | null;
  sourceCode: string | null;
  defaultProps: BuilderProps;
  propsSchema: BuilderPropsSchema;
};

export type SaveComponentPayload = {
  stableId?: string;
  componentId?: number | null;    // FK to components.id (new schema, used by save-page.ts)
  componentKey?: string;         // component key (legacy editor field, used by builder-editor.tsx)
  instanceProps?: BuilderProps;  // written to instance_props column (new schema)
  props?: BuilderProps;          // legacy props field (used by builder-editor.tsx)
  sortOrder?: number;
  css?: string | null;
  mobileCss?: string | null;
  customCss?: string | null;
  customCssMobile?: string | null;
  width?: number | null;
  widthMobile?: number | null;
  height?: number | null;
  heightMobile?: number | null;
  align?: string | null;
  mobileAlign?: string | null;
  style?: StyleProps;
};

export type SaveSectionPayload = {
  stableId?: string;
  name?: string | null;
  sortOrder?: number;
  css?: string | null;
  mobileCss?: string | null;
  minHeight?: number | null;
  minHeightMobile?: number | null;
  maxWidth?: number | null;
  maxWidthMobile?: number | null;
  paddingX?: number | null;
  paddingXMobile?: number | null;
  paddingY?: number | null;
  paddingYMobile?: number | null;
  backgroundColor?: string | null;
  backgroundImageUrl?: string | null;
  display?: string | null;
  flexDirection?: string | null;
  flexWrap?: string | null;
  flexJustify?: string | null;
  flexAlign?: string | null;
  gap?: number | null;
  gridCols?: number | null;
  gridRows?: number | null;
  borderWidth?: number | null;
  borderColor?: string | null;
  borderRadius?: number | null;
  shadow?: string | null;
  opacity?: number | null;
  overflow?: string | null;
  zIndex?: number | null;
  style?: StyleProps;
  components?: SaveComponentPayload[];
};

export type SavePagePayload = {
  locale?: string;
  expectedRevision?: number;
  title?: string | null;
  status?: BuilderStatus;
  css?: string | null;
  maxWidth?: number | null;
  maxWidthMobile?: number | null;
  gutterX?: number | null;
  gutterXMobile?: number | null;
  style?: StyleProps;
  sections?: SaveSectionPayload[];
};

export type SavePageResponse = {
  ok: true;
  slug: string;
  revision: number;
};
