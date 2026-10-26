import { pgTable, bigint, text, timestamp, jsonb, integer, boolean, uuid } from "drizzle-orm/pg-core";
import { pageSections } from "./pages";

export const components = pgTable("components", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  path: text("path"),
  name: text("name"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  key: text("key").unique(),
  isActive: boolean("is_active").notNull().default(true),
  defaultProps: jsonb("default_props").notNull().default({}),
  defaultPropsI18n: jsonb("default_props_i18n").notNull().default({}),
  renderMode: text("render_mode").notNull().default("registry"), // registry | html
  templateHtml: text("template_html"),
  sourceCode: text("source_code"),
  /**
   * Editor-Schema. Fuer Code-Komponenten ein Read-Model: die Quelle ist
   * `lib/site/schemas/components.ts`, `pnpm sync:builder-components` schreibt
   * sie hier hinein. Quelle der Wahrheit ist die Spalte nur fuer im Admin
   * gebaute HTML-Komponenten (`render_mode = 'html'`) — die haben keinen Code.
   * Aufloesung an einer Stelle: resolveComponentSchema().
   */
  propsSchema: jsonb("props_schema").notNull().default({}),
});

export const componentsSection = pgTable("components_section", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  width: bigint("width", { mode: "number" }),
  height: bigint("height", { mode: "number" }),
  css: text("css"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  pageSectionId: bigint("page_section_id", { mode: "number" }).references(() => pageSections.id, {
    onDelete: "cascade",
  }),
  componentId: bigint("component_id", { mode: "number" }).references(() => components.id, {
    onDelete: "restrict",
  }),
  sortOrder: integer("sort_order").notNull().default(0),
  mobileCss: text("mobile_css"),
  widthMobile: integer("width_mobile"),
  heightMobile: integer("height_mobile"),
  align: text("align"),
  mobileAlign: text("mobile_align"),
  stableId: uuid("stable_id").notNull().defaultRandom().unique(),
  instanceProps: jsonb("instance_props").notNull().default({}),
  /** Generische Style-Schicht des Page-Builders, siehe lib/page-builder/style-props.ts. */
  style: jsonb("style").notNull().default({}),
});


// NOTE: the `component_props` table that once lived here was dropped by
// 20260327210000_stable_instance_ids.sql (`drop table ... cascade`), which also
// removed components_section.component_props_id. Props now live directly on
// pages.default_props / components.default_props / components_section.instance_props.
