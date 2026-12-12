import { z } from "zod";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { components, componentsSection, pageSections, pages } from "@/lib/db/schema";
import { updatePageProps } from "@/lib/pages/revisions";
import { appendBlockToPage, removeBlockBySectionId } from "@/lib/page-builder/append-block";
import {
  addBlockToDocument,
  builderPageBlocks,
  isBuilderPage as isBuilderSlug,
  loadBuilderDocument,
  removeBlockFromDocument,
  setBuilderPageStatus,
  updateBlockPropsInDocument,
  type BlockWriteFailure,
} from "@/lib/page-builder/document-blocks";
import { PAGE_TYPE_BUILDER } from "@/lib/page-builder/page-types";
import { getDefaultPropsForBuilderComponent } from "@/components/pagebuilder/shared/component-registry";
import { resolveComponentSchema, resolvePageSchema } from "@/lib/site/schemas";
import { normalizeBuilderSlug, isReservedSlug } from "@/lib/page-builder/reserved-slugs";
import { revalidateQuietly } from "@/lib/mcp/cache-safe";
import type { UndoPayload } from "./audit";

/**
 * Die Inhalts-Operationen dieser Instanz.
 *
 * GEMEINSAME GRUNDLAGE BEIDER SCHNITTSTELLEN: `/api/mcp` (JSON-RPC, fuer
 * KI-Werkzeuge) und `/api/v1` (REST, fuer alles andere) sind zwei Transporte
 * ueber genau dieser Registry. Deshalb steht hier die Fachlogik und dort nur
 * Auth, Protokoll und Formatumwandlung — sonst haetten zwei Schnittstellen zwei
 * Verhaltensweisen, und der Bug in der einen waere in der anderen nicht.
 *
 * Bewusst GROB und sicher geschnitten, nicht fein und maechtig. Es gibt kein
 * `run_sql`, kein `write_file`, kein `exec` — ein Sprachmodell, das sich vertut,
 * soll hoechstens einen Text an die falsche Stelle schreiben, und das ist mit
 * einem Klick zurueckgenommen.
 *
 * Jedes schreibende Werkzeug liefert `undo` mit: den Zustand VOR der Aenderung,
 * in der Form, die `lib/mcp/undo.ts` wieder einspielen kann. Ohne dieses Feld
 * waere die Ruecknahme spaeter nicht nachruestbar.
 *
 * KEINE Guards in dieser Datei. Wer fragen darf, entscheidet der Route-Handler
 * einmal zentral am Token — genauso, wie `/api/admin/*` es einmal am
 * Admin-Guard entscheidet.
 */

/**
 * Fehler mit HTTP-Bedeutung.
 *
 * Der MCP-Transport interessiert sich nicht dafuer — er packt jeden Fehler in
 * `isError` — aber REST muss 404 von 400 unterscheiden koennen. Ein Handler,
 * der einen gewoehnlichen `Error` wirft, landet weiterhin auf 400; der Status
 * ist eine Praezisierung, keine Pflicht.
 */
export class ToolError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
    this.name = "ToolError";
  }
}

export type ToolResult = {
  /** Wird als JSON an das Modell zurueckgegeben. */
  data: Record<string, unknown>;
  /** Menschenlesbar fuers Protokoll im Admin. */
  summary?: string;
  target?: string;
  /** Vorzustand fuer die Ruecknahme. Nur bei schreibenden Werkzeugen. */
  undo?: UndoPayload;
};

/** Fehlergrund einer Dokument-Schreiboperation → HTTP-Status. Exportiert, weil
 * `__check.ts` die Zuordnung festnagelt: ein Revisionskonflikt MUSS 409 sein,
 * sonst liest ein Aufrufer 400 und wiederholt nicht, statt neu zu laden. */
export function statusOf(reason: BlockWriteFailure): number {
  return reason === "not_found" ? 404 : reason === "conflict" ? 409 : 400;
}

export type McpTool = {
  name: string;
  description: string;
  /** JSON-Schema fuer den MCP-Wire. */
  inputSchema: Record<string, unknown>;
  /** Schreibend? Bestimmt, ob ein Nur-Lese-Token es benutzen darf. */
  write: boolean;
  handler: (args: unknown) => Promise<ToolResult>;
};

/* ────────────────────────── Lesen ────────────────────────── */

const listPages: McpTool = {
  name: "list_pages",
  description:
    "Listet alle Seiten mit Slug, Titel, Status und Seitentyp. Startpunkt fuer jede Aenderung an Inhalten.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  write: false,
  async handler() {
    const rows = await db
      .select({
        slug: pages.slug,
        title: pages.title,
        status: pages.status,
        pageType: pages.pageType,
      })
      .from(pages)
      .orderBy(asc(pages.id));
    return { data: { pages: rows } };
  },
};

const GetPageArgs = z.object({ slug: z.string().min(1) });

const getPage: McpTool = {
  name: "get_page",
  description:
    "Liefert eine Seite: Typ, Status, Props samt Feld-Schema und die Bloecke in Reihenfolge. Der Seitentyp entscheidet, womit man sie aendert — builder_page ueber die Bloecke (update_block_props), alles andere ueber update_page_props.",
  inputSchema: {
    type: "object",
    required: ["slug"],
    properties: { slug: { type: "string", description: "z. B. \"home\"" } },
    additionalProperties: false,
  },
  write: false,
  async handler(raw) {
    const { slug } = GetPageArgs.parse(raw);
    const [page] = await db
      .select({
        id: pages.id,
        slug: pages.slug,
        title: pages.title,
        status: pages.status,
        pageType: pages.pageType,
        defaultProps: pages.defaultProps,
        defaultPropsSchema: pages.defaultPropsSchema,
      })
      .from(pages)
      .where(eq(pages.slug, slug))
      .limit(1);
    if (!page) throw new ToolError(`Seite "${slug}" nicht gefunden.`, 404);

    // Zwei Speicherorte, ein Ergebnis — siehe `isBuilderPage` unten.
    const blocks = page.pageType === PAGE_TYPE_BUILDER
      ? await builderPageBlocks(page.slug)
      : (
          await db
            .select({
              pageSectionId: pageSections.id,
              sortOrder: pageSections.sortOrder,
              componentKey: components.key,
              instanceProps: componentsSection.instanceProps,
            })
            .from(pageSections)
            .innerJoin(componentsSection, eq(componentsSection.pageSectionId, pageSections.id))
            .innerJoin(components, eq(components.id, componentsSection.componentId))
            .where(eq(pageSections.pageId, page.id))
            .orderBy(asc(pageSections.sortOrder))
        ).map((row) => ({
          // Eine Block-Kennung, egal woher der Block kommt. Bei Code-Seiten ist
          // das die pageSectionId als Text, bei Builder-Seiten die stableId.
          id: String(row.pageSectionId),
          componentKey: row.componentKey ?? "",
          props: (row.instanceProps ?? {}) as Record<string, unknown>,
          position: row.sortOrder ?? 0,
        }));

    return {
      data: {
        slug: page.slug,
        title: page.title,
        status: page.status,
        pageType: page.pageType,
        // Bei Builder-Seiten wird `default_props` nicht gerendert — der Inhalt
        // steckt in den Bloecken. Es hier trotzdem auszugeben, waere eine
        // Einladung, an der falschen Stelle zu schreiben.
        props: page.pageType === PAGE_TYPE_BUILDER ? undefined : (page.defaultProps ?? {}),
        propsSchema:
          page.pageType === PAGE_TYPE_BUILDER
            ? undefined
            : resolvePageSchema(
                page.slug,
                (page.defaultPropsSchema ?? {}) as Record<string, never>,
                (page.defaultProps ?? {}) as Record<string, unknown>,
              ),
        blocks,
      },
      target: `page:${slug}`,
    };
  },
};

const listBlocks: McpTool = {
  name: "list_blocks",
  description:
    "Listet die verfuegbaren Bloecke (Komponenten) mit Key, Name und Feld-Schema. Der Key aus dieser Liste ist der einzige gueltige Wert fuer add_block.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  write: false,
  async handler() {
    const rows = await db
      .select({
        key: components.key,
        name: components.name,
        propsSchema: components.propsSchema,
        defaultProps: components.defaultProps,
      })
      .from(components)
      .where(eq(components.isActive, true))
      .orderBy(asc(components.key));

    return {
      data: {
        blocks: rows
          .filter((r) => r.key)
          .map((r) => ({
            key: r.key,
            name: r.name?.trim() || r.key,
            propsSchema: resolveComponentSchema(
              r.key as string,
              (r.propsSchema ?? {}) as Record<string, never>,
              (r.defaultProps ?? {}) as Record<string, unknown>,
            ),
          })),
      },
    };
  },
};

/* ────────────────────────── Schreiben ────────────────────────── */

const UpdatePropsArgs = z.object({
  slug: z.string().min(1),
  /** Teilbaum; wird ueber die bestehenden Props gelegt. */
  props: z.record(z.string(), z.unknown()),
});

const updatePagePropsTool: McpTool = {
  name: "update_page_props",
  description:
    "Aendert Texte und Werte einer Seite. Die uebergebenen Felder werden ueber die bestehenden gelegt, nicht ersetzt — was nicht genannt wird, bleibt. Vorher get_page aufrufen, um Feldnamen und Struktur zu kennen.",
  inputSchema: {
    type: "object",
    required: ["slug", "props"],
    properties: {
      slug: { type: "string" },
      props: {
        type: "object",
        description: "Teilbaum der zu aendernden Felder, verschachtelt wie in get_page.props",
      },
    },
    additionalProperties: false,
  },
  write: true,
  async handler(raw) {
    const { slug, props } = UpdatePropsArgs.parse(raw);

    const [row] = await db
      .select({ defaultProps: pages.defaultProps, pageType: pages.pageType })
      .from(pages)
      .where(eq(pages.slug, slug))
      .limit(1);
    if (!row) throw new ToolError(`Seite "${slug}" nicht gefunden.`, 404);

    // Bei einer Builder-Seite rendert niemand `default_props` — der Inhalt
    // steckt in den Bloecken. Ein Schreibvorgang hierher waere erfolgreich und
    // wirkungslos zugleich, und genau das ist der Fehler, den man Tage spaeter
    // sucht. Deshalb abgelehnt statt still geschluckt.
    if (row.pageType === PAGE_TYPE_BUILDER) {
      throw new ToolError(
        `"${slug}" ist eine Builder-Seite; ihre Texte stehen in den Bloecken. ` +
          `Bloecke mit get_page lesen und mit update_block_props aendern.`,
        409,
      );
    }

    const before = (row.defaultProps ?? {}) as Record<string, unknown>;
    const merged = deepMerge(before, props);

    const { error } = await updatePageProps(slug, "mcp", () => ({ defaultProps: merged }));
    if (error) throw new Error(error);
    revalidateQuietly(slug);

    return {
      data: { ok: true, slug, changedKeys: Object.keys(props) },
      summary: `Seite "${slug}": ${Object.keys(props).join(", ")} geaendert`,
      target: `page:${slug}`,
      undo: { kind: "page_props", slug, defaultProps: before },
    };
  },
};

const AddBlockArgs = z.object({
  slug: z.string().min(1),
  componentKey: z.string().min(1),
  props: z.record(z.string(), z.unknown()).optional(),
  atIndex: z.number().int().min(0).optional(),
});

const addBlock: McpTool = {
  name: "add_block",
  description:
    "Haengt einen Block an eine Seite. componentKey muss aus list_blocks stammen. Ohne atIndex kommt der Block ans Ende. Die Standardwerte des Blocks werden uebernommen; props ueberschreibt einzelne davon. Bei einer veroeffentlichten Seite ist der Block sofort oeffentlich.",
  inputSchema: {
    type: "object",
    required: ["slug", "componentKey"],
    properties: {
      slug: { type: "string" },
      componentKey: { type: "string", description: "Key aus list_blocks, z. B. \"hero_3\"" },
      props: { type: "object", description: "Startwerte, ueberschreiben die Defaults des Blocks" },
      atIndex: { type: "number", description: "0-basierte Position; ohne Angabe ans Ende" },
    },
    additionalProperties: false,
  },
  write: true,
  async handler(raw) {
    const args = AddBlockArgs.parse(raw);

    // Builder-Seite → Page Document. Code-Seite → page_sections.
    // Der Unterschied ist kein Stilfrage: fuer Builder-Seiten liest die
    // normalisierte Tabelle niemand mehr, fuer Code-Seiten gibt es das
    // Dokument nicht. Wer beides ueber einen Pfad schickt, schreibt die eine
    // Haelfte der Seiten ins Leere.
    if (await isBuilderSlug(args.slug)) {
      const before = await loadBuilderDocument(args.slug);
      const result = await addBlockToDocument({
        slug: args.slug,
        componentKey: args.componentKey,
        props: args.props,
        atIndex: args.atIndex ?? null,
      });
      if (!result.ok) throw new ToolError(result.error, statusOf(result.reason));
      revalidateQuietly(args.slug);
      return {
        data: { ok: true, blockId: result.blockId, position: result.position, revision: result.revision },
        summary: `Block "${args.componentKey}" zu Seite "${args.slug}" hinzugefuegt (Position ${result.position})`,
        target: `page:${args.slug}`,
        undo: { kind: "page_document", slug: args.slug, locale: before?.locale ?? "de", document: result.before },
      };
    }

    const result = await appendBlockToPage({
      slug: args.slug,
      componentKey: args.componentKey,
      instanceProps: args.props,
      atIndex: args.atIndex ?? null,
    });
    if (!result.ok) {
      // Kein Revisionskonflikt moeglich: die page_sections-Welt kennt keine
      // Revision. Bleibt "Seite/Komponente gibt es nicht" gegen "ungueltig".
      throw new ToolError(result.error, result.error.includes("nicht gefunden") ? 404 : 400);
    }

    return {
      data: { ok: true, blockId: String(result.pageSectionId), position: result.sortOrder },
      summary: `Block "${args.componentKey}" zu Seite "${args.slug}" hinzugefuegt (Position ${result.sortOrder})`,
      target: `page:${args.slug}`,
      undo: { kind: "page_section_added", pageSectionId: result.pageSectionId },
    };
  },
};

const RemoveBlockArgs = z.object({
  slug: z.string().min(1),
  blockId: z.string().min(1),
});

const removeBlock: McpTool = {
  name: "remove_block",
  description:
    "Entfernt einen Block von einer Seite. slug und blockId stammen aus get_page.blocks — die Kennung ist eine Zeichenkette, nicht zwingend eine Zahl.",
  inputSchema: {
    type: "object",
    required: ["slug", "blockId"],
    properties: {
      slug: { type: "string" },
      blockId: { type: "string", description: "id aus get_page.blocks" },
    },
    additionalProperties: false,
  },
  write: true,
  async handler(raw) {
    const args = RemoveBlockArgs.parse(raw);

    if (await isBuilderSlug(args.slug)) {
      const before = await loadBuilderDocument(args.slug);
      const result = await removeBlockFromDocument({ slug: args.slug, blockId: args.blockId });
      if (!result.ok) throw new ToolError(result.error, statusOf(result.reason));
      revalidateQuietly(args.slug);
      return {
        data: { ok: true, removed: args.blockId, revision: result.revision },
        summary: `Block "${args.blockId}" von Seite "${args.slug}" entfernt`,
        target: `page:${args.slug}`,
        undo: { kind: "page_document", slug: args.slug, locale: before?.locale ?? "de", document: result.before },
      };
    }

    // Code-Seite: die Kennung ist die pageSectionId.
    const pageSectionId = Number(args.blockId);
    if (!Number.isInteger(pageSectionId)) {
      throw new ToolError(`"${args.blockId}" ist keine gueltige Blockkennung fuer diese Seite.`, 400);
    }

    // Vorzustand vollstaendig sichern — sonst ist das Entfernen endgueltig.
    const [section] = await db
      .select({
        pageId: pageSections.pageId,
        sortOrder: pageSections.sortOrder,
        name: pageSections.name,
      })
      .from(pageSections)
      .where(eq(pageSections.id, pageSectionId))
      .limit(1);
    if (!section) throw new ToolError(`Block ${pageSectionId} nicht gefunden.`, 404);

    const contents = await db
      .select({
        componentKey: components.key,
        instanceProps: componentsSection.instanceProps,
        sortOrder: componentsSection.sortOrder,
      })
      .from(componentsSection)
      .innerJoin(components, eq(components.id, componentsSection.componentId))
      .where(eq(componentsSection.pageSectionId, pageSectionId));

    // page_sections.page_id ist im Schema nullable, in der Praxis nie null —
    // die Abfrage wird uebersprungen statt eine kaputte Bedingung zu bauen.
    const [page] = section.pageId
      ? await db.select({ slug: pages.slug }).from(pages).where(eq(pages.id, section.pageId)).limit(1)
      : [];

    await removeBlockBySectionId(pageSectionId, page?.slug);

    return {
      data: { ok: true, removed: args.blockId },
      summary: `Block "${section.name ?? pageSectionId}" von Seite "${page?.slug ?? args.slug}" entfernt`,
      target: page ? `page:${page.slug}` : undefined,
      undo: {
        kind: "page_section_removed",
        slug: page?.slug ?? "",
        sortOrder: section.sortOrder,
        name: section.name,
        contents,
      },
    };
  },
};

const UpdateBlockPropsArgs = z.object({
  slug: z.string().min(1),
  blockId: z.string().min(1),
  props: z.record(z.string(), z.unknown()),
});

const updateBlockPropsTool: McpTool = {
  name: "update_block_props",
  description:
    "Aendert die Texte und Werte EINES Blocks. Die uebergebenen Felder werden ueber die bestehenden gelegt, nicht ersetzt — was nicht genannt wird, bleibt. Das ist der Weg, Inhalte einer Builder-Seite zu aendern; vorher get_page aufrufen, um blockId und Feldnamen zu kennen.",
  inputSchema: {
    type: "object",
    required: ["slug", "blockId", "props"],
    properties: {
      slug: { type: "string" },
      blockId: { type: "string", description: "id aus get_page.blocks" },
      props: { type: "object", description: "Teilbaum der zu aendernden Felder" },
    },
    additionalProperties: false,
  },
  write: true,
  async handler(raw) {
    const args = UpdateBlockPropsArgs.parse(raw);

    if (await isBuilderSlug(args.slug)) {
      const before = await loadBuilderDocument(args.slug);
      const result = await updateBlockPropsInDocument({
        slug: args.slug,
        blockId: args.blockId,
        props: args.props,
        merge: deepMerge,
      });
      if (!result.ok) throw new ToolError(result.error, statusOf(result.reason));
      revalidateQuietly(args.slug);
      return {
        data: { ok: true, blockId: args.blockId, changedKeys: Object.keys(args.props), revision: result.revision },
        summary: `Block "${args.blockId}" auf "${args.slug}": ${Object.keys(args.props).join(", ")} geaendert`,
        target: `page:${args.slug}`,
        undo: { kind: "page_document", slug: args.slug, locale: before?.locale ?? "de", document: result.before },
      };
    }

    const pageSectionId = Number(args.blockId);
    if (!Number.isInteger(pageSectionId)) {
      throw new ToolError(`"${args.blockId}" ist keine gueltige Blockkennung fuer diese Seite.`, 400);
    }

    const [row] = await db
      .select({ id: componentsSection.id, instanceProps: componentsSection.instanceProps })
      .from(componentsSection)
      .where(eq(componentsSection.pageSectionId, pageSectionId))
      .limit(1);
    if (!row) throw new ToolError(`Block ${pageSectionId} nicht gefunden.`, 404);

    const beforeProps = (row.instanceProps ?? {}) as Record<string, unknown>;
    await db
      .update(componentsSection)
      .set({ instanceProps: deepMerge(beforeProps, args.props) })
      .where(eq(componentsSection.id, row.id));
    revalidateQuietly(args.slug);

    return {
      data: { ok: true, blockId: args.blockId, changedKeys: Object.keys(args.props) },
      summary: `Block "${args.blockId}" auf "${args.slug}": ${Object.keys(args.props).join(", ")} geaendert`,
      target: `page:${args.slug}`,
      undo: { kind: "component_props", componentsSectionId: row.id, instanceProps: beforeProps, slug: args.slug },
    };
  },
};

const SetPageStatusArgs = z.object({
  slug: z.string().min(1),
  status: z.enum(["draft", "published"]),
});

const setPageStatus: McpTool = {
  name: "set_page_status",
  description:
    "Veroeffentlicht eine Seite oder nimmt sie zurueck in den Entwurf. Bei einer Builder-Seite wird beim Veroeffentlichen der aktuelle Entwurf zum oeffentlichen Stand.",
  inputSchema: {
    type: "object",
    required: ["slug", "status"],
    properties: {
      slug: { type: "string" },
      status: { type: "string", enum: ["draft", "published"] },
    },
    additionalProperties: false,
  },
  write: true,
  async handler(raw) {
    const args = SetPageStatusArgs.parse(raw);
    const [page] = await db
      .select({ id: pages.id, status: pages.status, pageType: pages.pageType })
      .from(pages)
      .where(eq(pages.slug, args.slug))
      .limit(1);
    if (!page) throw new ToolError(`Seite "${args.slug}" nicht gefunden.`, 404);

    const before = page.status === "published" ? "published" : "draft";

    if (page.pageType === PAGE_TYPE_BUILDER) {
      // Ueber den Save-Pfad, nicht per UPDATE auf `pages.status`: nur er kopiert
      // den Entwurf in `published_document`. Ein blosser Statuswechsel liesse
      // eine Seite als "veroeffentlicht" gelten, die oeffentlich 404 ist.
      const { error } = await setBuilderPageStatus(args.slug, args.status);
      if (error) throw new ToolError(error, 409);
    } else {
      await db.update(pages).set({ status: args.status }).where(eq(pages.id, page.id));
    }
    revalidateQuietly(args.slug);

    return {
      data: { ok: true, slug: args.slug, status: args.status },
      summary: `Seite "${args.slug}" ist jetzt ${args.status === "published" ? "veroeffentlicht" : "Entwurf"}`,
      target: `page:${args.slug}`,
      undo: { kind: "page_status", slug: args.slug, status: before },
    };
  },
};

const CreatePageArgs = z.object({
  slug: z.string().min(1),
  title: z.string().min(1),
  status: z.enum(["draft", "published"]).default("draft"),
});

const createPage: McpTool = {
  name: "create_page",
  description:
    "Legt eine leere Builder-Seite an. Danach mit add_block befuellen. Neue Seiten sind standardmaessig Entwurf.",
  inputSchema: {
    type: "object",
    required: ["slug", "title"],
    properties: {
      slug: { type: "string", description: "Kleinbuchstaben, Bindestriche, z. B. \"leistungen\"" },
      title: { type: "string" },
      status: { type: "string", enum: ["draft", "published"] },
    },
    additionalProperties: false,
  },
  write: true,
  async handler(raw) {
    const args = CreatePageArgs.parse(raw);
    const slug = normalizeBuilderSlug(args.slug);
    if (!slug) throw new ToolError("Slug ist leer.");
    if (isReservedSlug(slug)) throw new ToolError(`Slug "${slug}" ist reserviert.`, 409);

    const [existing] = await db.select({ id: pages.id }).from(pages).where(eq(pages.slug, slug)).limit(1);
    if (existing) throw new ToolError(`Seite "${slug}" existiert bereits.`, 409);

    await db.insert(pages).values({
      slug,
      title: args.title.trim(),
      status: args.status,
      pageType: "builder_page",
      defaultProps: {},
    });
    revalidateQuietly(slug);

    return {
      data: { ok: true, slug },
      summary: `Seite "${slug}" angelegt (${args.status})`,
      target: `page:${slug}`,
      undo: { kind: "page_created", slug },
    };
  },
};

/* ────────────────────────── Registry ────────────────────────── */

export const MCP_TOOLS: McpTool[] = [
  listPages,
  getPage,
  listBlocks,
  updatePagePropsTool,
  updateBlockPropsTool,
  addBlock,
  removeBlock,
  createPage,
  setPageStatus,
];

export const TOOLS_BY_NAME = new Map(MCP_TOOLS.map((t) => [t.name, t]));

/**
 * Anzeigename und Verhaltens-Hinweise je Werkzeug (MCP `annotations`).
 *
 * Clients entscheiden daran, was sie ohne Rueckfrage ausfuehren: ChatGPT und
 * Claude fragen bei `readOnlyHint: false` nach, bei `destructiveHint: true`
 * deutlicher. `openWorldHint: false` — alles bleibt in dieser Instanz.
 * Hinweise, keine Sicherheitsgrenze: die Schreibsperre sitzt am Token.
 */
const TOOL_META: Record<string, { title: string; destructive?: boolean; idempotent?: boolean }> = {
  list_pages: { title: "Seiten auflisten" },
  get_page: { title: "Seite lesen" },
  list_blocks: { title: "Verfuegbare Bloecke" },
  update_page_props: { title: "Seiteninhalte aendern", idempotent: true },
  update_block_props: { title: "Block bearbeiten", idempotent: true },
  add_block: { title: "Block hinzufuegen" },
  remove_block: { title: "Block entfernen", destructive: true },
  create_page: { title: "Seite anlegen" },
  set_page_status: { title: "Seite veroeffentlichen/zurueckziehen", idempotent: true },
};

function definitionOf(t: McpTool) {
  const meta = TOOL_META[t.name] ?? { title: t.name };
  return {
    name: t.name,
    title: meta.title,
    description: t.description,
    inputSchema: t.inputSchema,
    annotations: {
      title: meta.title,
      readOnlyHint: !t.write,
      destructiveHint: t.write ? Boolean(meta.destructive) : false,
      idempotentHint: !t.write || Boolean(meta.idempotent),
      openWorldHint: false,
    },
  };
}

/** Nur die Felder, die der MCP-Wire kennt. */
export const TOOL_DEFINITIONS = MCP_TOOLS.map(definitionOf);

/** Was ein Token sieht: ein Nur-Lese-Token bekommt schreibende Werkzeuge gar
 * nicht erst angeboten — ein Modell, das sie nicht kennt, versucht sie nicht. */
export function toolDefinitionsFor(canWrite: boolean) {
  return MCP_TOOLS.filter((t) => canWrite || !t.write).map(definitionOf);
}

/** Server-Instructions: landen bei Claude/ChatGPT im Systemkontext. */
export const MCP_SERVER_INSTRUCTIONS = [
  "Inhaltsverwaltung dieser Website (Seiten, Bloecke, Felder).",
  "Ablauf: list_pages → get_page(slug) → aendern. Der Seitentyp entscheidet den Weg:",
  "builder_page ueber Bloecke (update_block_props, add_block, remove_block),",
  "alle anderen Seiten ueber update_page_props.",
  "Vor add_block mit list_blocks die verfuegbaren Block-Typen und ihre Felder holen.",
  "Aenderungen an veroeffentlichten Seiten sind sofort live — im Zweifel erst nachfragen.",
  "Bei einem Revisionskonflikt (409) die Seite neu lesen und erneut versuchen.",
  "Jede Aenderung ist im Admin unter „Schnittstellen“ einzeln zuruecknehmbar.",
].join(" ");

/**
 * Rekursiv mischen, damit `props: { hero: { title: "x" } }` nicht den ganzen
 * hero-Block ersetzt. Arrays werden bewusst ersetzt statt zusammengefuehrt —
 * bei einer Liste von Karten ist "die dritte weg" eine gueltige Absicht.
 */
function deepMerge(
  base: Record<string, unknown>,
  patch: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(patch)) {
    const prev = out[key];
    if (
      value && typeof value === "object" && !Array.isArray(value) &&
      prev && typeof prev === "object" && !Array.isArray(prev)
    ) {
      out[key] = deepMerge(prev as Record<string, unknown>, value as Record<string, unknown>);
    } else {
      out[key] = value;
    }
  }
  return out;
}

export { deepMerge, getDefaultPropsForBuilderComponent };
