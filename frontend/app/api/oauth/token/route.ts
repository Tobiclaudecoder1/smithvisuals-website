import { getModuleConfig } from "@/lib/modules/module-store";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import { authenticateClient, exchangeCode, refreshGrant, OAuthError } from "@/lib/mcp/oauth";
import { clientCredentials, jsonResponse, oauthErrorResponse, preflight, readParams } from "@/lib/mcp/oauth-http";

/**
 * Token-Endpunkt: authorization_code (+ PKCE) und refresh_token.
 *
 * Kein Session-Cookie — der Beweis ist der Code samt code_verifier bzw. das
 * Refresh-Token, bei vertraulichen Clients zusaetzlich das Secret. Rate-Limit
 * vor allem anderen, sonst waere das Raten von Codes gratis.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const OPTIONS = preflight;

export async function POST(req: Request): Promise<Response> {
  if (!(await getModuleConfig()).mcp) return new Response("Not Found", { status: 404 });

  const limited = await rateLimitGuard({
    route: "api/oauth/token",
    maxAttempts: 60,
    windowSeconds: 600,
    blockDurationSeconds: 900,
    headers: req.headers,
    message: "Zu viele Token-Anfragen",
  });
  if (limited) return limited;

  try {
    const params = await readParams(req);
    const { clientId, clientSecret } = clientCredentials(req, params);
    if (!clientId) throw new OAuthError("invalid_client", "client_id fehlt.");
    const client = await authenticateClient(clientId, clientSecret);
    if (!client) throw new OAuthError("invalid_client", "Client unbekannt oder Secret falsch.");

    const grantType = params.get("grant_type");
    if (grantType === "authorization_code") {
      const code = params.get("code");
      const verifier = params.get("code_verifier");
      const redirectUri = params.get("redirect_uri") ?? (client.redirectUris.length === 1 ? client.redirectUris[0] : null);
      if (!code || !verifier || !redirectUri) {
        throw new OAuthError("invalid_request", "code, code_verifier und redirect_uri sind Pflicht.");
      }
      return jsonResponse(
        await exchangeCode({ client, code, redirectUri, codeVerifier: verifier, resource: params.get("resource") }),
      );
    }
    if (grantType === "refresh_token") {
      const refreshToken = params.get("refresh_token");
      if (!refreshToken) throw new OAuthError("invalid_request", "refresh_token fehlt.");
      return jsonResponse(await refreshGrant({ client, refreshToken, requestedScope: params.get("scope") }));
    }
    throw new OAuthError("unsupported_grant_type", "Nur authorization_code und refresh_token.");
  } catch (err) {
    return oauthErrorResponse(err);
  }
}
