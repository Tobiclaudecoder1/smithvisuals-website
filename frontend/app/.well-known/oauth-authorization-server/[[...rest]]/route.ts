import { getModuleConfig } from "@/lib/modules/module-store";
import { resolveSiteUrl } from "@/lib/site-url";
import { authorizationServerMetadata } from "@/lib/mcp/oauth";
import { jsonResponse, preflight } from "@/lib/mcp/oauth-http";

/** RFC 8414 — Authorization Server Metadata. Catch-all wie bei der Resource. */
export const dynamic = "force-dynamic";
export const OPTIONS = preflight;

export async function GET(): Promise<Response> {
  if (!(await getModuleConfig()).mcp) return new Response("Not Found", { status: 404 });
  return jsonResponse(authorizationServerMetadata(await resolveSiteUrl()), 200, {
    "Cache-Control": "public, max-age=300",
  });
}
