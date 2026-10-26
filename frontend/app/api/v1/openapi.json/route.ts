import { resolveSiteUrl } from "@/lib/site-url";
import { getModuleConfig } from "@/lib/modules/module-store";
import { authenticateMcpToken, bearerFromHeaders } from "@/lib/mcp/tokens";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import { buildOpenApiDocument } from "@/lib/api/operations";

/**
 * OpenAPI 3.1, aus der Operations-Registry abgeleitet — importierbar in
 * Postman, Insomnia oder einen Client-Generator.
 *
 * Dynamisch, nicht statisch: die Server-URL kommt aus `resolveSiteUrl()` zur
 * Laufzeit. Eine statische Datei wuerde die Domain des Build-Zeitpunkts
 * einbacken (Eiserne Regel 5).
 */
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request): Promise<Response> {
  if (!(await getModuleConfig()).mcp) return new Response("Not Found", { status: 404 });

  const limited = await rateLimitGuard({
    route: "api/v1",
    maxAttempts: 120,
    windowSeconds: 60,
    blockDurationSeconds: 300,
    headers: req.headers,
    message: "Zu viele API-Anfragen",
  });
  if (limited) return limited;

  const token = await authenticateMcpToken(bearerFromHeaders(req.headers));
  if (!token) {
    return Response.json(
      { error: { code: "unauthorized", message: "Kein gueltiges Token." } },
      { status: 401, headers: { "WWW-Authenticate": 'Bearer realm="nextcms-api"' } },
    );
  }

  return Response.json(buildOpenApiDocument(await resolveSiteUrl()));
}
