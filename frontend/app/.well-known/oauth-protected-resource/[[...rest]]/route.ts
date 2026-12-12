import { getModuleConfig } from "@/lib/modules/module-store";
import { resolveSiteUrl } from "@/lib/site-url";
import { protectedResourceMetadata } from "@/lib/mcp/oauth";
import { jsonResponse, preflight } from "@/lib/mcp/oauth-http";

/**
 * RFC 9728 — Protected Resource Metadata. Unter dem Wurzelpfad UND unter
 * `/.well-known/oauth-protected-resource/api/mcp` (pfadbasierte Variante, die
 * MCP-Clients zuerst probieren), daher der optionale Catch-all.
 * Dynamisch, weil die Basis-URL zur Laufzeit feststeht (Eiserne Regel 5).
 */
export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

export async function GET(): Promise<Response> {
  if (!(await getModuleConfig()).mcp) return new Response("Not Found", { status: 404 });
  return jsonResponse(protectedResourceMetadata(await resolveSiteUrl()), 200, {
    "Cache-Control": "public, max-age=300",
  });
}
