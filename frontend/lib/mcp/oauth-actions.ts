"use server";

import { requireAdminAccess } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import { resolveSiteUrl } from "@/lib/site-url";
import {
  buildRedirect,
  checkAuthorizeRequest,
  createAuthorizationCode,
  readAuthorizeParams,
} from "./oauth";

/**
 * Zustimmung auf /oauth/authorize.
 *
 * Beide Actions starten mit dem Admin-Guard fuer genau die Berechtigung, die
 * auch /admin/mcp verlangt: wer dort keine Tokens anlegen darf, darf auch
 * keinem KI-Client Zugriff geben. Danach wird die komplette Anfrage NEU
 * geprueft — die versteckten Felder kommen vom Browser und sind damit
 * Benutzereingabe.
 *
 * Rueckgabe ist die Ziel-URL, nicht ein redirect(): der Client navigiert per
 * window.location. So gilt die CSP `form-action 'self'` nicht fuer den
 * Sprung zum fremden Client, und es gibt keinen Unterschied zwischen
 * hydriertem und nicht hydriertem Formular.
 */

async function guard() {
  const user = await requireAdminAccess("interfaces.manage");
  if (!(await getModuleConfig()).mcp) throw new Error("Die KI-Schnittstelle ist deaktiviert.");
  return user;
}

export async function approveAuthorizationAction(
  formData: FormData,
): Promise<{ redirectTo: string } | { error: string }> {
  const user = await guard();
  const siteUrl = await resolveSiteUrl();
  const params = readAuthorizeParams((k) => formData.get(k) as string | null);
  const check = await checkAuthorizeRequest(params, siteUrl);

  if (!check.ok && check.fatal) return { error: check.message };
  if (!check.ok) {
    return {
      redirectTo: buildRedirect(check.redirectUri, {
        error: check.error,
        error_description: check.message,
        state: params.state,
        iss: siteUrl,
      }),
    };
  }

  // Schreibrecht nur, wenn der Client es anfragt UND der Admin es ankreuzt.
  const canWrite = check.wantsWrite && formData.get("canWrite") === "on";

  const code = await createAuthorizationCode({
    clientId: check.client.clientId,
    userId: user.id,
    redirectUri: check.redirectUri,
    codeChallenge: params.codeChallenge,
    canWrite,
    resource: params.resource,
  });

  return { redirectTo: buildRedirect(check.redirectUri, { code, state: params.state, iss: siteUrl }) };
}

export async function denyAuthorizationAction(
  formData: FormData,
): Promise<{ redirectTo: string } | { error: string }> {
  await guard();
  const siteUrl = await resolveSiteUrl();
  const params = readAuthorizeParams((k) => formData.get(k) as string | null);
  const check = await checkAuthorizeRequest(params, siteUrl);
  if (!check.ok && check.fatal) return { error: check.message };
  return {
    redirectTo: buildRedirect(check.redirectUri, {
      error: "access_denied",
      error_description: "Zugriff abgelehnt.",
      state: params.state,
      iss: siteUrl,
    }),
  };
}
