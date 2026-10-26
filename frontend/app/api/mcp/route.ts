import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { getModuleConfig } from "@/lib/modules/module-store";
import { rateLimitGuard, clientIpFromHeaders } from "@/lib/security/rate-limit";
import { authenticateMcpToken, bearerFromHeaders, type AuthedToken } from "@/lib/mcp/tokens";
import { recordAudit, truncateError } from "@/lib/mcp/audit";
import { TOOL_DEFINITIONS, TOOLS_BY_NAME, type ToolResult } from "@/lib/mcp/tools";

/**
 * MCP-Endpunkt dieser Instanz.
 *
 * AUTORISIERUNG: ausschliesslich ueber das Bearer-Token, hier einmal zentral
 * geprueft — genau wie `/api/admin/*` seinen Admin-Guard einmal prueft. Die
 * Werkzeuge in lib/mcp/tools.ts tragen deshalb bewusst keine eigenen Guards;
 * sie sind Repository-Code und von aussen nicht erreichbar.
 *
 * STATELESS: `sessionIdGenerator: undefined`, pro Request ein frischer Server
 * und Transport, danach geschlossen. Eine Session-Map im Modulscope waere eine
 * Wette darauf, dass alle Requests denselben Prozess treffen — in einer
 * containerisierten oder serverlosen Umgebung stimmt das nicht, und der zweite
 * Request bekaeme ein 404 auf seine eigene Session.
 *
 * Der Client MUSS `Accept: application/json, text/event-stream` senden, sonst
 * antwortet der Transport mit 406, noch bevor unser Code laeuft.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonRpcError(status: number, code: number, message: string): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code, message } }), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Liest den Tool-Namen aus dem Body, ohne den Request zu verbrauchen. */
async function peekCall(req: Request): Promise<{ method?: string; tool?: string; args?: unknown }> {
  if (req.method !== "POST") return {};
  try {
    const json = (await req.clone().json()) as Record<string, unknown>;
    const params = (json.params ?? {}) as Record<string, unknown>;
    return {
      method: typeof json.method === "string" ? json.method : undefined,
      tool: typeof params.name === "string" ? params.name : undefined,
      args: params.arguments,
    };
  } catch {
    return {};
  }
}

async function handle(req: Request): Promise<Response> {
  const startedAt = Date.now();

  // Modul-Gate vor allem anderen: ist die Schnittstelle aus, existiert sie nicht.
  if (!(await getModuleConfig()).mcp) {
    return new Response("Not Found", { status: 404 });
  }

  // Rate Limit vor der Token-Pruefung: sonst ist das Raten von Tokens gratis.
  const ip = clientIpFromHeaders(req.headers);
  const limited = await rateLimitGuard({
    route: "api/mcp",
    maxAttempts: 120,
    windowSeconds: 60,
    blockDurationSeconds: 300,
    headers: req.headers,
    message: "Zu viele MCP-Anfragen",
  });
  if (limited) return limited;

  const token: AuthedToken | null = await authenticateMcpToken(bearerFromHeaders(req.headers));
  if (!token) {
    // Kein Hinweis darauf, WORAN es lag — fehlend, falsch, abgelaufen oder
    // deaktiviert sind von aussen ununterscheidbar.
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json", "WWW-Authenticate": 'Bearer realm="nextcms-mcp"' },
    });
  }

  const call = await peekCall(req);

  // Zweites Limit, diesmal am Token: ein einzelner Schluessel darf die
  // Datenbank nicht mit einer Schleife vollschreiben, auch nicht von vielen IPs.
  if (call.method === "tools/call") {
    const perToken = await rateLimitGuard({
      route: "api/mcp/call",
      maxAttempts: 60,
      windowSeconds: 60,
      blockDurationSeconds: 300,
      headers: req.headers,
      subject: `mcp-token:${token.id}`,
      message: "Zu viele Werkzeug-Aufrufe fuer dieses Token",
    });
    if (perToken) return perToken;
  }

  // Schreibsperre: ein Nur-Lese-Token kommt an schreibende Werkzeuge nicht heran.
  if (call.tool) {
    const tool = TOOLS_BY_NAME.get(call.tool);
    if (tool?.write && !token.canWrite) {
      await recordAudit({
        tokenId: token.id, tokenName: token.name, tool: call.tool, ok: false, ip,
        error: "Token darf nicht schreiben", args: call.args,
        responseMs: Date.now() - startedAt,
      });
      return jsonRpcError(403, -32000, `Dieses Token darf nur lesen. "${call.tool}" schreibt.`);
    }
  }

  const server = new Server(
    { name: "nextcms", version: "1.0.0" },
    { capabilities: { tools: {} } },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOL_DEFINITIONS }));

  // Per-Request-Closure statt AsyncLocalStorage: der Server entsteht ohnehin
  // pro Request, damit reicht eine gewoehnliche Variable.
  let toolError: string | null = null;

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    const tool = TOOLS_BY_NAME.get(name);
    const toolStart = Date.now();

    if (!tool) {
      toolError = `Unbekanntes Werkzeug: ${name}`;
      return {
        isError: true,
        content: [{ type: "text" as const, text: JSON.stringify({ error: toolError }) }],
      };
    }

    try {
      const result: ToolResult = await tool.handler(args ?? {});
      await recordAudit({
        tokenId: token.id,
        tokenName: token.name,
        tool: name,
        summary: result.summary ?? null,
        target: result.target ?? null,
        args,
        ok: true,
        ip,
        responseMs: Date.now() - toolStart,
        before: result.undo ?? null,
        after: result.data,
      });
      return { content: [{ type: "text" as const, text: JSON.stringify(result.data, null, 2) }] };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      toolError = message;
      await recordAudit({
        tokenId: token.id, tokenName: token.name, tool: name, args, ok: false, ip,
        error: message, responseMs: Date.now() - toolStart,
      });
      return {
        isError: true,
        content: [{ type: "text" as const, text: JSON.stringify({ error: truncateError(message) }) }],
      };
    }
  });

  const transport = new WebStandardStreamableHTTPServerTransport({
    // Stateless — siehe Kopfkommentar.
    sessionIdGenerator: undefined,
    // Ohne das baut der Transport einen SSE-Stream, dessen Promise erst beim
    // Schliessen resolved. In einem Route-Handler will man die fertige Antwort.
    enableJsonResponse: true,
  });

  try {
    await server.connect(transport);
    return await transport.handleRequest(req);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    await recordAudit({
      tokenId: token.id, tokenName: token.name, tool: call.tool ?? null, ok: false, ip,
      error: message, responseMs: Date.now() - startedAt,
    });
    return jsonRpcError(500, -32603, "Interner Fehler im MCP-Transport.");
  } finally {
    await transport.close().catch(() => {});
    await server.close().catch(() => {});
  }
}

export const POST = handle;
export const GET = handle;
export const DELETE = handle;
