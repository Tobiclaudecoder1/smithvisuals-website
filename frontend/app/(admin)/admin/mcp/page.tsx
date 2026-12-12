import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import Loading from "@/components/layout/loading";
import { getModuleConfig } from "@/lib/modules/module-store";
import { listMcpTokens } from "@/lib/mcp/tokens";
import { listAuditEntries } from "@/lib/mcp/audit";
import { resolveSiteUrl } from "@/lib/site-url";
import { Plug } from "lucide-react";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import McpClient from "./mcp-client";
import { API_BASE_PATH, describeApi } from "@/lib/api/operations";
import {
  createTokenAction,
  deleteTokenAction,
  toggleTokenAction,
  undoAction,
} from "@/lib/mcp/admin-actions";

export const metadata = { title: "Schnittstellen | Admin" };

export default async function AdminMcpPage() {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).mcp) notFound();

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <AdminPageHeader
        title="Schnittstellen (API & MCP)"
        description="KI-Assistenten (ChatGPT, Claude) verbinden, Zugangstoken verwalten und Änderungen zurücknehmen. Ein Token gilt für REST-API und MCP."
        icon={<Plug className="h-5 w-5" />}
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Schnittstellen" }]}
      />
      <Suspense fallback={<Loading label="Wird geladen…" animation="spinner" />}>
        <McpContent />
      </Suspense>
    </main>
  );
}

async function McpContent() {
  noStore();
  const [tokens, audit, siteUrl] = await Promise.all([
    listMcpTokens(),
    listAuditEntries(100),
    resolveSiteUrl(),
  ]);

  return (
    <McpClient
      tokens={tokens}
      audit={audit}
      mcpEndpoint={`${siteUrl}/api/mcp`}
      apiEndpoint={`${siteUrl}${API_BASE_PATH}`}
      operations={describeApi(siteUrl).operations}
      createToken={createTokenAction}
      toggleToken={toggleTokenAction}
      deleteToken={deleteTokenAction}
      undo={undoAction}
    />
  );
}
