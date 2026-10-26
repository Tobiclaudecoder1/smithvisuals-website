import { pgTable, bigint, text, timestamp, jsonb, integer, numeric, boolean, uuid, index, uniqueIndex } from "drizzle-orm/pg-core";

export const pageCategories = pgTable("page_categories", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  key: text("key").notNull().unique(),
  label: text("label").notNull(),
  pluralLabel: text("plural_label").notNull(),
  slugPrefix: text("slug_prefix").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * `pages.search_vector` (generated tsvector + GIN) steht bewusst NICHT hier,
 * sondern nur in der Custom-Migration 0011. `drizzle-kit generate` diffed das
 * TS-Schema gegen seinen eigenen Snapshot unter `migrations/meta/`, nie gegen
 * die laufende DB — eine Spalte, die nie in einem Snapshot landet, taucht im
 * Diff nicht auf und wird darum auch nie gedroppt. Wäre sie hier als `text`
 * abgebildet, würde Drizzle stattdessen versuchen, eine normale Spalte
 * anzulegen, und mit der GENERATED-Definition kollidieren.
 */
export const pages = pgTable("pages", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  title: text("title"),
  slug: text("slug").notNull().unique(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  status: text("status").notNull().default("draft"), // draft | published
  /** Geplanter Veröffentlichungszeitpunkt; NULL = keine Planung. */
  publishAt: timestamp("publish_at", { withTimezone: true }),
  css: text("css"),
  maxWidth: integer("max_width"),
  maxWidthMobile: integer("max_width_mobile"),
  gutterX: integer("gutter_x"),
  gutterXMobile: integer("gutter_x_mobile"),
  pageType: text("page_type").notNull().default("builder_page"),
  defaultProps: jsonb("default_props").notNull().default({}),
  defaultPropsI18n: jsonb("default_props_i18n").notNull().default({}),
  /**
   * Editor-Schema — NUR fuer Seiten, die es im Code nicht gibt.
   *
   * Quelle der Wahrheit ist `lib/site/schemas/<slug>.ts`; steht der Slug dort,
   * ist diese Spalte fuer ihn wirkungslos (resolvePageSchema, `??` ohne Merge).
   * Gefuellt wird sie ausschliesslich fuer im Admin angelegte Builder-/Service-
   * Seiten (app/(admin)/admin/pagebuilder/page.tsx) — die haben keinen Code,
   * von dem sie abweichen koennten. Deshalb ist sie bei allen geseedeten Zeilen
   * `{}` und soll es bleiben.
   */
  defaultPropsSchema: jsonb("default_props_schema").notNull().default({}),
  categoryKey: text("category_key").references(() => pageCategories.key),
  /** Generische Style-Schicht des Page-Builders, siehe lib/page-builder/style-props.ts. */
  style: jsonb("style").notNull().default({}),
});

/** The single content source for one page and locale. */
export const pageDocuments = pgTable(
  "page_documents",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    pageId: bigint("page_id", { mode: "number" })
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    locale: text("locale").notNull().default("de"),
    draftDocument: jsonb("draft_document").notNull(),
    publishedDocument: jsonb("published_document"),
    schemaVersion: integer("schema_version").notNull().default(1),
    revision: integer("revision").notNull().default(1),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("page_documents_page_locale_uidx").on(t.pageId, t.locale),
    index("page_documents_page_id_idx").on(t.pageId),
  ],
);

export const pageSections = pgTable("page_sections", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedByDefaultAsIdentity(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  css: text("css"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  pageId: bigint("page_id", { mode: "number" }).references(() => pages.id, { onDelete: "cascade" }),
  name: text("name"),
  sortOrder: integer("sort_order").notNull().default(0),
  mobileCss: text("mobile_css"),
  minHeight: integer("min_height"),
  minHeightMobile: integer("min_height_mobile"),
  maxWidth: integer("max_width"),
  maxWidthMobile: integer("max_width_mobile"),
  paddingX: integer("padding_x"),
  paddingXMobile: integer("padding_x_mobile"),
  paddingY: integer("padding_y"),
  paddingYMobile: integer("padding_y_mobile"),
  backgroundColor: text("background_color"),
  backgroundImageUrl: text("background_image_url"),
  stableId: uuid("stable_id").notNull().defaultRandom().unique(),
  // Flex/grid layout controls (20260405100000_page_builder_flex_grid.sql)
  display: text("display").default("block"),
  flexDirection: text("flex_direction"),
  flexWrap: text("flex_wrap"),
  flexJustify: text("flex_justify"),
  flexAlign: text("flex_align"),
  gap: integer("gap"),
  gridCols: integer("grid_cols"),
  gridRows: integer("grid_rows"),
  // Section styling (20260405110000_page_builder_section_styling.sql)
  borderWidth: integer("border_width").default(0),
  borderColor: text("border_color"),
  borderRadius: integer("border_radius").default(0),
  shadow: text("shadow").default("none"),
  opacity: numeric("opacity").default("1.0"),
  overflow: text("overflow").default("visible"),
  zIndex: integer("z_index"),
  /** Generische Style-Schicht des Page-Builders, siehe lib/page-builder/style-props.ts. */
  style: jsonb("style").notNull().default({}),
});

/**
 * Snapshot der Props einer Seite vor jedem Speichern (Undo im Seiten-Editor).
 *
 * `created_by` hält bewusst nur die auth_user.id als Text ohne FK: eine
 * gelöschte Person soll die Revision nicht mitlöschen oder blockieren.
 */
export const pageRevisions = pgTable(
  "page_revisions",
  {
    id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
    pageId: bigint("page_id", { mode: "number" })
      .notNull()
      .references(() => pages.id, { onDelete: "cascade" }),
    defaultProps: jsonb("default_props").notNull().default({}),
    defaultPropsI18n: jsonb("default_props_i18n").notNull().default({}),
    /** z.B. "vor Speichern 2026-07-28 14:03" */
    label: text("label"),
    createdBy: text("created_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("page_revisions_page_id_created_at_idx").on(t.pageId, t.createdAt.desc())],
);

export const pageSeo = pgTable("page_seo", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  route: text("route").notNull().unique(),
  metaTitle: text("meta_title"),
  metaDescription: text("meta_description"),
  ogTitle: text("og_title"),
  ogDescription: text("og_description"),
  ogImageUrl: text("og_image_url"),
  canonicalUrl: text("canonical_url"),
  noIndex: boolean("no_index").notNull().default(false),
  structuredData: jsonb("structured_data"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  focusKeyword: text("focus_keyword"),
  focusKeywordSynonyms: text("focus_keyword_synonyms"),
  robotsMeta: text("robots_meta"),
  schemaType: text("schema_type"),
});
