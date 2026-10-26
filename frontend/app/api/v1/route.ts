import { resolveSiteUrl } from "@/lib/site-url";
import { getModuleConfig } from "@/lib/modules/module-store";
import { authenticateMcpToken, bearerFromHeaders } from "@/lib/mcp/tokens";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import { describeApi } from "@/lib/api/operations";

/**
 * Selbstbeschreibung der Schnittstelle: welche Operationen es gibt, unter
 * welchem Pfad, und was sie erwarten.
 *
 * Hinter dem Token, obwohl nichts Geheimes drinsteht — es gibt keinen Grund,
 * einem Unbekannten die Angriffsflaeche vorzulesen.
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

  return Response.json(describeApi(await resolveSiteUrl()));
}
