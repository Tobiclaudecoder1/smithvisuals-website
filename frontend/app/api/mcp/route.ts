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
import { MCP_SERVER_INSTRUCTIONS, TOOLS_BY_NAME, toolDefinitionsFor, type ToolResult } from "@/lib/mcp/tools";
import { resolveSiteUrl } from "@/lib/site-url";
import { CORS_HEADERS, preflight } from "@/lib/mcp/oauth-http";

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
 *
 * ZWEI WEGE ZUM TOKEN, EINE PRUEFUNG: ein im Admin erzeugtes Token (Claude
 * Code, Cursor, Skripte) oder eine OAuth-Verbindung (ChatGPT, Claude.ai —
 * siehe lib/mcp/oauth.ts). Beides landet in `mcp_tokens` und laeuft durch
 * `authenticateMcpToken`. Der 401 traegt `resource_metadata` (RFC 9728) —
 * daran findet ein Client den Weg zur Anmeldung.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function jsonRpcError(status: number, code: number, message: string): Response {
  return new Response(JSON.stringify({ jsonrpc: "2.0", error: { code, message } }), {
    status,
    headers: { "Content-Type": "application/json", ...CORS_HEADERS },
  });
}

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [k, v] of Object.entries(CORS_HEADERS)) headers.set(k, v);
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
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
  if (limited) return withCors(limited);

  const token: AuthedToken | null = await authenticateMcpToken(bearerFromHeaders(req.headers));
  if (!token) {
    // Kein Hinweis darauf, WORAN es lag — fehlend, falsch, abgelaufen oder
    // deaktiviert sind von aussen ununterscheidbar.
    const siteUrl = await resolveSiteUrl();
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401,
      headers: {
        "Content-Type": "application/json",
        "WWW-Authenticate": `Bearer realm="nextcms-mcp", resource_metadata="${siteUrl}/.well-known/oauth-protected-resource/api/mcp", scope="mcp:read mcp:write"`,
        ...CORS_HEADERS,
      },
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
    if (perToken) return withCors(perToken);
  }

  const server = new Server(
    { name: "nextcms", title: "NextCMS", version: "1.1.0" },
    { capabilities: { tools: {} }, instructions: MCP_SERVER_INSTRUCTIONS },
  );

  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: toolDefinitionsFor(token.canWrite) }));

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

    // Schreibsperre: ein Nur-Lese-Token kommt an schreibende Werkzeuge nicht
    // heran. Als Werkzeug-Fehler statt HTTP 403 — ein 403 werten ChatGPT und
    // Claude als kaputte Verbindung, eine Werkzeug-Antwort liest das Modell.
    if (tool.write && !token.canWrite) {
      toolError = "Token darf nicht schreiben";
      await recordAudit({
        tokenId: token.id, tokenName: token.name, tool: name, ok: false, ip,
        error: toolError, args, responseMs: Date.now() - toolStart,
      });
      return {
        isError: true,
        content: [{ type: "text" as const, text: JSON.stringify({ error: `Diese Verbindung darf nur lesen. "${name}" schreibt.` }) }],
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
    return withCors(await transport.handleRequest(req));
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

export const OPTIONS = preflight;
export const POST = handle;
export const GET = handle;
export const DELETE = handle;
