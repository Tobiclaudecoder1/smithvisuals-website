import { getModuleConfig } from "@/lib/modules/module-store";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import { isAllowedRedirectUri, registerClient, OAuthError } from "@/lib/mcp/oauth";
import { jsonResponse, oauthErrorResponse, preflight } from "@/lib/mcp/oauth-http";

/**
 * Dynamic Client Registration (RFC 7591).
 *
 * Anonym erreichbar — so verlangen es ChatGPT und Claude. Ungefaehrlich, weil
 * eine Registrierung keinen Zugriff gewaehrt: sie legt nur Name und erlaubte
 * Rueckspruenge fest. Zugriff entsteht erst durch die Zustimmung eines Admins
 * auf /oauth/authorize. Begrenzt per Rate-Limit, damit niemand die Tabelle
 * vollschreibt; unbenutzte Clients raeumt registerClient() nach 30 Tagen weg.
 */

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const OPTIONS = preflight;

export async function POST(req: Request): Promise<Response> {
  if (!(await getModuleConfig()).mcp) return new Response("Not Found", { status: 404 });

  const limited = await rateLimitGuard({
    route: "api/oauth/register",
    maxAttempts: 20,
    windowSeconds: 3600,
    blockDurationSeconds: 3600,
    headers: req.headers,
    message: "Zu viele Client-Registrierungen",
  });
  if (limited) return limited;

  try {
    const text = await req.text();
    if (text.length > 16_384) throw new OAuthError("invalid_client_metadata", "Anfrage zu gross.");
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new OAuthError("invalid_client_metadata", "Body muss JSON sein.");
    }

    const uris = Array.isArray(body.redirect_uris) ? body.redirect_uris : [];
    if (uris.length === 0 || uris.length > 10 || !uris.every((u) => typeof u === "string")) {
      throw new OAuthError("invalid_redirect_uri", "redirect_uris: 1–10 URIs erforderlich.");
    }
    const bad = (uris as string[]).find((u) => !isAllowedRedirectUri(u));
    if (bad) throw new OAuthError("invalid_redirect_uri", `Nicht erlaubte redirect_uri: ${bad.slice(0, 200)}`);

    const grantTypes = Array.isArray(body.grant_types) ? body.grant_types : ["authorization_code"];
    if (grantTypes.some((g) => g !== "authorization_code" && g !== "refresh_token")) {
      throw new OAuthError("invalid_client_metadata", "Nur authorization_code und refresh_token.");
    }
    const responseTypes = Array.isArray(body.response_types) ? body.response_types : ["code"];
    if (responseTypes.some((r) => r !== "code")) {
      throw new OAuthError("invalid_client_metadata", "Nur response_type code.");
    }

    const method = typeof body.token_endpoint_auth_method === "string" ? body.token_endpoint_auth_method : "none";
    if (!["none", "client_secret_post", "client_secret_basic"].includes(method)) {
      throw new OAuthError("invalid_client_metadata", "token_endpoint_auth_method nicht unterstuetzt.");
    }

    const rawName = typeof body.client_name === "string" ? body.client_name : "";
    // Steuerzeichen raus, Laenge begrenzen — der Name steht auf der
    // Zustimmungsseite und im Admin.
    const clientName = rawName.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 80) || "KI-Client";

    const { client, clientSecret } = await registerClient({
      clientName,
      redirectUris: uris as string[],
      tokenEndpointAuthMethod: method as "none" | "client_secret_post" | "client_secret_basic",
    });

    return jsonResponse(
      {
        client_id: client.clientId,
        client_id_issued_at: Math.floor(Date.now() / 1000),
        ...(clientSecret ? { client_secret: clientSecret, client_secret_expires_at: 0 } : {}),
        client_name: client.clientName,
        redirect_uris: client.redirectUris,
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: client.tokenEndpointAuthMethod,
        scope: "mcp:read mcp:write",
      },
      201,
    );
  } catch (err) {
    return oauthErrorResponse(err);
  }
}
