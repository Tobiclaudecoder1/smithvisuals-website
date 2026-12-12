import { OAuthError } from "./oauth";

/**
 * HTTP-Kleinkram der OAuth-/MCP-Endpunkte.
 *
 * CORS `*` ist hier richtig und kein Aufweichen: keiner dieser Endpunkte liest
 * ein Cookie. Autorisiert wird ausschliesslich per Bearer-Token, PKCE oder
 * Client-Secret im Request selbst — ein fremder Origin gewinnt durch CORS
 * nichts, was er nicht ohnehin per curl haette. Browserbasierte Clients (MCP
 * Inspector, Web-Apps) brauchen es aber.
 */
export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Authorization, Content-Type, Accept, Mcp-Protocol-Version, Mcp-Session-Id, Last-Event-ID",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Max-Age": "86400",
};

export function preflight(): Response {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export function jsonResponse(body: unknown, status = 200, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      Pragma: "no-cache",
      ...CORS_HEADERS,
      ...extra,
    },
  });
}

export function oauthErrorResponse(err: unknown): Response {
  if (err instanceof OAuthError) {
    const extra: Record<string, string> =
      err.code === "invalid_client" ? { "WWW-Authenticate": 'Basic realm="nextcms-oauth"' } : {};
    return jsonResponse(
      { error: err.code, error_description: err.message },
      err.code === "invalid_client" ? 401 : err.status,
      extra,
    );
  }
  console.error("[oauth] unerwarteter Fehler", err);
  return jsonResponse({ error: "server_error" }, 500);
}

/** Token-/Revoke-Endpunkte: form-urlencoded laut Spec, JSON aus Kulanz. */
export async function readParams(req: Request): Promise<URLSearchParams> {
  const type = req.headers.get("content-type") ?? "";
  const text = await req.text();
  if (text.length > 16_384) throw new OAuthError("invalid_request", "Anfrage zu gross.");
  if (type.includes("application/json")) {
    try {
      const json = JSON.parse(text) as Record<string, unknown>;
      const out = new URLSearchParams();
      for (const [k, v] of Object.entries(json)) if (typeof v === "string") out.set(k, v);
      return out;
    } catch {
      throw new OAuthError("invalid_request", "Ungueltiges JSON.");
    }
  }
  return new URLSearchParams(text);
}

/** client_id/secret aus Basic-Header (client_secret_basic) oder Body. */
export function clientCredentials(req: Request, params: URLSearchParams): {
  clientId: string | null;
  clientSecret: string | null;
} {
  const auth = req.headers.get("authorization") ?? "";
  const m = /^Basic\s+(.+)$/i.exec(auth.trim());
  if (m) {
    try {
      const decoded = Buffer.from(m[1], "base64").toString("utf8");
      const idx = decoded.indexOf(":");
      if (idx > 0) {
        return {
          clientId: decodeURIComponent(decoded.slice(0, idx)),
          clientSecret: decodeURIComponent(decoded.slice(idx + 1)),
        };
      }
    } catch {
      /* faellt auf den Body zurueck */
    }
  }
  return { clientId: params.get("client_id"), clientSecret: params.get("client_secret") };
}
