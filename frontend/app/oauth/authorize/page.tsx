import { notFound, redirect } from "next/navigation";
import { AuthBrand } from "@/components/site/auth-brand";
import { getAdminUserWith, getCurrentUser } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import { resolveSiteUrl } from "@/lib/site-url";
import { buildRedirect, checkAuthorizeRequest, readAuthorizeParams } from "@/lib/mcp/oauth";
import { approveAuthorizationAction, denyAuthorizationAction } from "@/lib/mcp/oauth-actions";
import ConsentForm from "./consent-form";

/**
 * OAuth-Zustimmung: ein KI-Client (ChatGPT, Claude …) moechte auf den
 * MCP-Endpunkt zugreifen.
 *
 * Reihenfolge, bewusst ohne Suspense-Grenze (sonst werden redirect()/notFound()
 * zu Client-Navigationen in einer 200-Antwort):
 *   1. Modul-Gate → 404
 *   2. nicht eingeloggt → Login mit ?next= zurueck hierher
 *   3. eingeloggt ohne Berechtigung "interfaces.manage" → Hinweis, kein Code
 *   4. Anfrage pruefen — Client/Redirect kaputt: Fehlerseite (nie dorthin
 *      leiten, sonst Open Redirect); sonstige Fehler: per Redirect an den Client
 *   5. Zustimmungsformular
 */

export const dynamic = "force-dynamic";
export const metadata = { title: "Zugriff freigeben", robots: { index: false, follow: false } };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-svh w-full items-center justify-center p-6 md:p-10">
      <div className="flex w-full max-w-md flex-col gap-6">
        <AuthBrand />
        <div className="rounded-xl border border-border bg-card p-6 text-card-foreground shadow-sm">{children}</div>
      </div>
    </div>
  );
}

export default async function AuthorizePage({ searchParams }: { searchParams: SearchParams }) {
  if (!(await getModuleConfig()).mcp) notFound();

  const sp = await searchParams;
  const first = (k: string) => {
    const v = sp[k];
    return Array.isArray(v) ? (v[0] ?? null) : (v ?? null);
  };

  const user = await getAdminUserWith("interfaces.manage");
  if (!user) {
    if (!(await getCurrentUser())) {
      const qs = new URLSearchParams();
      for (const [k, v] of Object.entries(sp)) if (typeof v === "string") qs.set(k, v);
      redirect(`/auth/login?next=${encodeURIComponent(`/oauth/authorize?${qs.toString()}`)}`);
    }
    return (
      <Card>
        <h1 className="text-lg font-semibold">Keine Berechtigung</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Dein Konto darf keine Schnittstellen-Zugänge vergeben. Melde dich mit einem
          Administrator-Konto an.
        </p>
      </Card>
    );
  }

  const siteUrl = await resolveSiteUrl();
  const params = readAuthorizeParams(first);
  const check = await checkAuthorizeRequest(params, siteUrl);

  if (!check.ok && check.fatal) {
    return (
      <Card>
        <h1 className="text-lg font-semibold">Anfrage ungültig</h1>
        <p className="mt-2 text-sm text-muted-foreground">{check.message}</p>
      </Card>
    );
  }
  if (!check.ok) {
    redirect(
      buildRedirect(check.redirectUri, {
        error: check.error,
        error_description: check.message,
        state: params.state,
        iss: siteUrl,
      }),
    );
  }

  let redirectHost = check.redirectUri;
  try {
    const u = new URL(check.redirectUri);
    redirectHost = u.host || `${u.protocol}//`;
  } catch {
    /* bleibt die rohe URI */
  }

  const hidden: Record<string, string> = {
    response_type: params.responseType,
    client_id: check.client.clientId,
    redirect_uri: check.redirectUri,
    code_challenge: params.codeChallenge,
    code_challenge_method: params.codeChallengeMethod,
    ...(params.state != null ? { state: params.state } : {}),
    ...(params.scope != null ? { scope: params.scope } : {}),
    ...(params.resource != null ? { resource: params.resource } : {}),
  };

  return (
    <Card>
      <ConsentForm
        clientName={check.client.clientName}
        redirectHost={redirectHost}
        userEmail={user.email}
        wantsWrite={check.wantsWrite}
        hidden={hidden}
        approve={approveAuthorizationAction}
        deny={denyAuthorizationAction}
      />
    </Card>
  );
}
