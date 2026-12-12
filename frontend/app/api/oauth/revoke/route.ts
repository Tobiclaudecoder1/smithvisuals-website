import { getModuleConfig } from "@/lib/modules/module-store";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import { authenticateClient, revokeToken, OAuthError } from "@/lib/mcp/oauth";
import { clientCredentials, oauthErrorResponse, preflight, readParams, CORS_HEADERS } from "@/lib/mcp/oauth-http";

/** Token-Widerruf (RFC 7009). Trennt die ganze Verbindung des Clients. */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const OPTIONS = preflight;

export async function POST(req: Request): Promise<Response> {
  if (!(await getModuleConfig()).mcp) return new Response("Not Found", { status: 404 });

  const limited = await rateLimitGuard({
    route: "api/oauth/revoke",
    maxAttempts: 30,
    windowSeconds: 600,
    blockDurationSeconds: 900,
    headers: req.headers,
  });
  if (limited) return limited;

  try {
    const params = await readParams(req);
    const { clientId, clientSecret } = clientCredentials(req, params);
    if (!clientId) throw new OAuthError("invalid_client", "client_id fehlt.");
    const client = await authenticateClient(clientId, clientSecret);
    if (!client) throw new OAuthError("invalid_client", "Client unbekannt oder Secret falsch.");
    const token = params.get("token");
    if (!token) throw new OAuthError("invalid_request", "token fehlt.");
    await revokeToken(client.clientId, token);
    // RFC 7009 §2.2: 200 auch fuer unbekannte Tokens.
    return new Response(null, { status: 200, headers: CORS_HEADERS });
  } catch (err) {
    return oauthErrorResponse(err);
  }
}
