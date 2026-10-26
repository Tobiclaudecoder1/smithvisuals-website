import { ZodError } from "zod";
import { getModuleConfig } from "@/lib/modules/module-store";
import { clientIpFromHeaders, rateLimitGuard } from "@/lib/security/rate-limit";
import { authenticateMcpToken, bearerFromHeaders, type AuthedToken } from "@/lib/mcp/tokens";
import { recordAudit, truncateError } from "@/lib/mcp/audit";
import { ToolError, type ToolResult } from "@/lib/mcp/tools";
import { OPERATIONS_BY_ID, toolOf } from "./operations";

/**
 * Der eine Weg durch `/api/v1`.
 *
 * AUTORISIERUNG: ausschliesslich das Bearer-Token, hier einmal zentral
 * geprueft — wie `/api/mcp` es einmal prueft und `/api/admin/*` einmal seinen
 * Admin-Guard. Die Operationen in `lib/mcp/tools.ts` tragen deshalb bewusst
 * keine eigenen Guards; sie sind Repository-Code und von aussen nur ueber
 * diesen Pfad erreichbar. Es gibt KEINE Session und KEINEN Cookie-Pfad in diese
 * Schnittstelle: ein Browser, der zufaellig als Admin eingeloggt ist, kommt
 * hier nicht rein, und damit ist CSRF gegen `/api/v1` kein Thema.
 *
 * REIHENFOLGE, und sie ist keine Geschmacksfrage:
 *   1. Modul-Gate — ist die Schnittstelle aus, existiert sie nicht (404).
 *   2. Rate Limit pro IP — VOR der Token-Pruefung, sonst ist das Durchprobieren
 *      von Token gratis.
 *   3. Token — ein 401 verraet nie, woran es lag.
 *   4. Schreibsperre — ein Nur-Lese-Token kommt an keine schreibende Route.
 *   5. Rate Limit pro Token auf Schreibzugriffe — ein Schluessel darf die
 *      Datenbank nicht mit einer Schleife vollschreiben, auch nicht von vielen
 *      IPs aus.
 */

export const API_RUNTIME = "nodejs";

/** 1 MiB. Props einer Seite sind Text, kein Upload. */
const MAX_BODY_BYTES = 1_048_576;

type ApiErrorCode =
  | "not_found"
  | "unauthorized"
  | "forbidden"
  | "invalid_request"
  | "conflict"
  | "internal";

function fail(status: number, code: ApiErrorCode, message: string, details?: unknown): Response {
  return Response.json({ error: { code, message, ...(details ? { details } : {}) } }, { status });
}

export async function handleApiRequest(
  req: Request,
  operationId: string,
  paramsPromise?: Promise<Record<string, string>>,
): Promise<Response> {
  const startedAt = Date.now();

  if (!(await getModuleConfig()).mcp) {
    // Kein eigener Fehlercode: aus ist aus, und von aussen soll nicht
    // unterscheidbar sein, ob es die Route nie gab oder sie abgeschaltet ist.
    return new Response("Not Found", { status: 404 });
  }

  const operation = OPERATIONS_BY_ID.get(operationId);
  if (!operation) return fail(500, "internal", `Unbekannte Operation "${operationId}".`);

  const ip = clientIpFromHeaders(req.headers);
  const limited = await rateLimitGuard({
    route: "api/v1",
    maxAttempts: 120,
    windowSeconds: 60,
    blockDurationSeconds: 300,
    headers: req.headers,
    message: "Zu viele API-Anfragen",
  });
  if (limited) return limited;

  const token: AuthedToken | null = await authenticateMcpToken(bearerFromHeaders(req.headers));
  if (!token) {
    return Response.json(
      { error: { code: "unauthorized", message: "Kein gueltiges Token." } },
      { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="nextcms-api"' } },
    );
  }

  const tool = toolOf(operation);

  if (tool.write && !token.canWrite) {
    await recordAudit({
      tokenId: token.id, tokenName: token.name, tool: tool.name, ok: false, ip,
      error: "Token darf nicht schreiben", responseMs: Date.now() - startedAt,
    });
    return fail(403, "forbidden", `Dieses Token darf nur lesen. ${operation.method} ${operation.path} schreibt.`);
  }

  if (tool.write) {
    const perToken = await rateLimitGuard({
      route: "api/v1/write",
      maxAttempts: 60,
      windowSeconds: 60,
      blockDurationSeconds: 300,
      headers: req.headers,
      subject: `api-token:${token.id}`,
      message: "Zu viele schreibende Aufrufe fuer dieses Token",
    });
    if (perToken) return perToken;
  }

  const params = paramsPromise ? await paramsPromise : {};

  let body: Record<string, unknown> = {};
  if (operation.bodySchema) {
    const parsed = await readJsonBody(req);
    if ("error" in parsed) return fail(400, "invalid_request", parsed.error);
    body = parsed.value;
  }

  let args: Record<string, unknown>;
  try {
    args = operation.args(decodeParams(params), body);
  } catch {
    return fail(400, "invalid_request", "Pfad oder Body passen nicht zu dieser Operation.");
  }

  try {
    const result: ToolResult = await tool.handler(args);
    await recordAudit({
      tokenId: token.id,
      tokenName: token.name,
      tool: tool.name,
      summary: result.summary ?? null,
      target: result.target ?? null,
      args,
      ok: true,
      ip,
      responseMs: Date.now() - startedAt,
      before: result.undo ?? null,
      after: result.data,
    });
    return Response.json(result.data, { status: operation.status });
  } catch (err) {
    const { status, code, message, details } = classify(err);
    await recordAudit({
      tokenId: token.id, tokenName: token.name, tool: tool.name, args, ok: false, ip,
      error: message, responseMs: Date.now() - startedAt,
    });
    return fail(status, code, message, details);
  }
}

/**
 * Ein Zod-Fehler ist immer ein Fehler des Aufrufers (400) und darf mit Details
 * heraus — er beschreibt die eigene Eingabe. Ein `ToolError` bringt seinen
 * Status selbst mit. Alles andere ist ein Fehler bei uns: 500, und die
 * Meldung bleibt drin, statt dem Aufrufer einen Stacktrace zu zeigen.
 */
function classify(err: unknown): {
  status: number;
  code: ApiErrorCode;
  message: string;
  details?: unknown;
} {
  if (err instanceof ZodError) {
    return {
      status: 400,
      code: "invalid_request",
      message: "Ungueltige Argumente.",
      details: err.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    };
  }
  if (err instanceof ToolError) {
    return {
      status: err.status,
      code: err.status === 404 ? "not_found" : err.status === 409 ? "conflict" : "invalid_request",
      message: err.message,
    };
  }
  const message = err instanceof Error ? err.message : String(err);
  console.error("[api/v1] Operation fehlgeschlagen:", err);
  return { status: 500, code: "internal", message: truncateError(message) };
}

async function readJsonBody(req: Request): Promise<{ value: Record<string, unknown> } | { error: string }> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return { error: "Body zu gross." };

  const raw = await req.text();
  // `content-length` ist ein Versprechen des Aufrufers, kein Beweis — deshalb
  // die gelesene Laenge noch einmal messen.
  if (raw.length > MAX_BODY_BYTES) return { error: "Body zu gross." };
  if (!raw.trim()) return { error: "Body fehlt." };

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { error: "Body muss ein JSON-Objekt sein." };
    }
    return { value: parsed as Record<string, unknown> };
  } catch {
    return { error: "Body ist kein gueltiges JSON." };
  }
}

/**
 * Next liefert Pfadsegmente URL-kodiert. Ohne das Dekodieren waere ein Slug mit
 * Sonderzeichen ein anderer Slug als der in der Datenbank.
 */
function decodeParams(params: Record<string, string>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(params)) {
    try {
      out[key] = decodeURIComponent(value);
    } catch {
      out[key] = value;
    }
  }
  return out;
}
