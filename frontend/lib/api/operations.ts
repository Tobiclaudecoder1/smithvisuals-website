import { TOOLS_BY_NAME, type McpTool } from "@/lib/mcp/tools";

/**
 * Die REST-Schnittstelle `/api/v1`.
 *
 * WARUM ES SIE NEBEN `/api/mcp` GIBT: MCP ist JSON-RPC ueber einen einzigen
 * Endpunkt und setzt einen MCP-Client voraus. Wer die Inhalte aus einem
 * Skript, einem n8n-Knoten, einer anderen Anwendung oder schlicht mit `curl`
 * pflegen will, braucht gewoehnliches REST. Beides sind TRANSPORTE ueber
 * derselben Operations-Registry in `lib/mcp/tools.ts` — die Fachlogik steht
 * genau einmal da, sonst haetten zwei Schnittstellen zwei Verhaltensweisen.
 *
 * Dieselben Token wie MCP (`ncms_…`, verwaltet unter `/admin/mcp`), dasselbe
 * Protokoll, dieselbe Ruecknahme. Ein Nur-Lese-Token kommt hier genauso wenig
 * an eine schreibende Route wie dort an ein schreibendes Werkzeug.
 *
 * Die Registry ist die einzige Quelle: Routing, Discovery und das
 * OpenAPI-Dokument werden daraus abgeleitet, nicht danebengepflegt.
 */

export type HttpMethod = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export type ApiOperation = {
  /** Stabiler Bezeichner, auch `operationId` im OpenAPI-Dokument. */
  id: string;
  method: HttpMethod;
  /** Pfad ohne Praefix, Platzhalter in geschweiften Klammern. */
  path: string;
  /** Name der Operation in `lib/mcp/tools.ts`. */
  tool: string;
  summary: string;
  /** Erfolgs-Status. 201 nur, wo wirklich etwas Neues entsteht. */
  status: number;
  /** JSON-Schema des Requestbodys; fehlt bei Routen ohne Body. */
  bodySchema?: Record<string, unknown>;
  /**
   * Baut die Argumente der Operation aus Pfadparametern und Body. Der Body ist
   * hier bereits ein Objekt (oder leer); geprueft wird er danach vom Zod-Schema
   * der Operation, nicht hier — sonst gaebe es zwei Stellen mit Regeln.
   */
  args: (params: Record<string, string>, body: Record<string, unknown>) => Record<string, unknown>;
};

const propsBody = {
  type: "object",
  required: ["props"],
  properties: {
    props: {
      type: "object",
      description: "Teilbaum der zu aendernden Felder. Was nicht genannt wird, bleibt.",
    },
  },
  additionalProperties: false,
} as const;

export const API_OPERATIONS: ApiOperation[] = [
  {
    id: "listPages",
    method: "GET",
    path: "/pages",
    tool: "list_pages",
    summary: "Alle Seiten mit Slug, Titel, Status und Seitentyp.",
    status: 200,
    args: () => ({}),
  },
  {
    id: "createPage",
    method: "POST",
    path: "/pages",
    tool: "create_page",
    summary: "Leere Builder-Seite anlegen (standardmaessig Entwurf).",
    status: 201,
    bodySchema: {
      type: "object",
      required: ["slug", "title"],
      properties: {
        slug: { type: "string" },
        title: { type: "string" },
        status: { type: "string", enum: ["draft", "published"] },
      },
      additionalProperties: false,
    },
    args: (_p, body) => body,
  },
  {
    id: "getPage",
    method: "GET",
    path: "/pages/{slug}",
    tool: "get_page",
    summary: "Eine Seite mit Props, Feld-Schema und Bloecken in Reihenfolge.",
    status: 200,
    args: (p) => ({ slug: p.slug }),
  },
  {
    id: "updatePageProps",
    method: "PATCH",
    path: "/pages/{slug}",
    tool: "update_page_props",
    summary:
      "Texte und Werte einer Code-Seite aendern. Fuer Builder-Seiten stattdessen die Bloecke aendern.",
    status: 200,
    bodySchema: propsBody,
    args: (p, body) => ({ slug: p.slug, props: body.props }),
  },
  {
    id: "setPageStatus",
    method: "PUT",
    path: "/pages/{slug}/status",
    tool: "set_page_status",
    summary: "Seite veroeffentlichen oder in den Entwurf zurueckholen.",
    status: 200,
    bodySchema: {
      type: "object",
      required: ["status"],
      properties: { status: { type: "string", enum: ["draft", "published"] } },
      additionalProperties: false,
    },
    args: (p, body) => ({ slug: p.slug, status: body.status }),
  },
  {
    id: "addBlock",
    method: "POST",
    path: "/pages/{slug}/blocks",
    tool: "add_block",
    summary: "Block an eine Seite anhaengen.",
    status: 201,
    bodySchema: {
      type: "object",
      required: ["componentKey"],
      properties: {
        componentKey: { type: "string", description: "Key aus GET /components" },
        props: { type: "object", description: "Startwerte, ueberschreiben die Defaults" },
        atIndex: { type: "number", description: "0-basierte Position; ohne Angabe ans Ende" },
      },
      additionalProperties: false,
    },
    // Pfad zuletzt, damit ein `slug` im Body den aus der URL nicht ueberstimmt:
    // sonst zeigte die Route auf eine Seite und schriebe auf eine andere.
    args: (p, body) => ({ ...body, slug: p.slug }),
  },
  {
    id: "updateBlockProps",
    method: "PATCH",
    path: "/pages/{slug}/blocks/{blockId}",
    tool: "update_block_props",
    summary: "Texte und Werte eines Blocks aendern.",
    status: 200,
    bodySchema: propsBody,
    args: (p, body) => ({ slug: p.slug, blockId: p.blockId, props: body.props }),
  },
  {
    id: "removeBlock",
    method: "DELETE",
    path: "/pages/{slug}/blocks/{blockId}",
    tool: "remove_block",
    summary: "Block von einer Seite entfernen.",
    status: 200,
    args: (p) => ({ slug: p.slug, blockId: p.blockId }),
  },
  {
    id: "listComponents",
    method: "GET",
    path: "/components",
    tool: "list_blocks",
    summary: "Verfuegbare Bloecke mit Key, Name und Feld-Schema.",
    status: 200,
    args: () => ({}),
  },
];

export const OPERATIONS_BY_ID = new Map(API_OPERATIONS.map((op) => [op.id, op]));

/** Basispfad. Die Version steckt im Pfad, damit ein Bruch eine `/v2` bekommt. */
export const API_BASE_PATH = "/api/v1";

export function toolOf(op: ApiOperation): McpTool {
  const tool = TOOLS_BY_NAME.get(op.tool);
  // Kann nur passieren, wenn jemand ein Werkzeug entfernt und die Operation
  // stehen laesst. `lib/api/__check.ts` faengt das vor dem Commit ab.
  if (!tool) throw new Error(`Operation "${op.id}" zeigt auf unbekanntes Werkzeug "${op.tool}".`);
  return tool;
}

export function isWrite(op: ApiOperation): boolean {
  return toolOf(op).write;
}

/** Kurze, menschenlesbare Uebersicht — die Antwort auf `GET /api/v1`. */
export function describeApi(baseUrl: string) {
  return {
    name: "NextCMS Content API",
    version: "1",
    baseUrl: `${baseUrl}${API_BASE_PATH}`,
    auth: "Bearer-Token aus /admin/mcp. Header: Authorization: Bearer ncms_…",
    openapi: `${baseUrl}${API_BASE_PATH}/openapi.json`,
    operations: API_OPERATIONS.map((op) => ({
      id: op.id,
      method: op.method,
      path: op.path,
      summary: op.summary,
      write: isWrite(op),
      body: op.bodySchema ?? null,
    })),
  };
}

/** OpenAPI 3.1, vollstaendig aus der Registry abgeleitet. */
export function buildOpenApiDocument(baseUrl: string) {
  const paths: Record<string, Record<string, unknown>> = {};

  for (const op of API_OPERATIONS) {
    const path = op.path;
    paths[path] ??= {};
    const params = [...path.matchAll(/\{(\w+)\}/g)].map((m) => ({
      name: m[1],
      in: "path",
      required: true,
      schema: { type: "string" },
    }));

    paths[path][op.method.toLowerCase()] = {
      operationId: op.id,
      summary: op.summary,
      tags: [path.startsWith("/pages") ? "pages" : "components"],
      security: [{ bearerAuth: [] }],
      ...(params.length ? { parameters: params } : {}),
      ...(op.bodySchema
        ? {
            requestBody: {
              required: true,
              content: { "application/json": { schema: op.bodySchema } },
            },
          }
        : {}),
      responses: {
        [String(op.status)]: {
          description: "OK",
          content: { "application/json": { schema: { type: "object" } } },
        },
        "400": { description: "Ungueltige Argumente", content: errorContent() },
        "401": { description: "Token fehlt, ist falsch, abgelaufen oder gesperrt", content: errorContent() },
        "403": { description: "Token darf nur lesen", content: errorContent() },
        "404": { description: "Nicht gefunden oder Modul abgeschaltet", content: errorContent() },
        "409": { description: "Konflikt (z. B. Slug belegt, Seite zwischenzeitlich geaendert)", content: errorContent() },
        "429": { description: "Rate Limit", content: errorContent() },
      },
    };
  }

  return {
    openapi: "3.1.0",
    info: {
      title: "NextCMS Content API",
      version: "1.0.0",
      description:
        "Inhalte dieser Instanz lesen und pflegen. Zugang per Bearer-Token aus /admin/mcp. " +
        "Jeder schreibende Aufruf steht im Aenderungsprotokoll und ist dort einzeln zuruecknehmbar.",
    },
    servers: [{ url: `${baseUrl}${API_BASE_PATH}` }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "ncms" },
      },
      schemas: {
        Error: {
          type: "object",
          properties: {
            error: {
              type: "object",
              properties: {
                code: { type: "string" },
                message: { type: "string" },
                details: {},
              },
              required: ["code", "message"],
            },
          },
          required: ["error"],
        },
      },
    },
    security: [{ bearerAuth: [] }],
    paths,
  };
}

function errorContent() {
  return { "application/json": { schema: { $ref: "#/components/schemas/Error" } } };
}
