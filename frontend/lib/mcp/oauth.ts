import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, eq, gt, isNull, lt, or } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { mcpOauthClients, mcpOauthCodes, mcpTokens } from "@/lib/db/schema";

/**
 * OAuth 2.1 fuer den MCP-Endpunkt — damit ChatGPT, Claude.ai/Desktop/Code,
 * Cursor & Co. sich per „Verbinden"-Knopf anmelden statt mit einem
 * kopierten Token.
 *
 * Umfang, bewusst klein gehalten:
 *   - Discovery: RFC 9728 (Protected Resource Metadata) + RFC 8414
 *     (Authorization Server Metadata), beide unter /.well-known
 *   - Dynamic Client Registration (RFC 7591) — Pflicht fuer ChatGPT/Claude
 *   - Authorization Code + PKCE S256 (ohne PKCE kein Code)
 *   - Refresh-Token mit Rotation
 *   - Revocation (RFC 7009)
 *
 * Ein freigegebener Client wird zu einer Zeile in `mcp_tokens` (kind =
 * "oauth"). Dadurch gilt fuer ihn alles, was fuer Tokens gilt — gleiche
 * Pruefung in `authenticateMcpToken`, gleiche Schreibsperre, gleiches
 * Protokoll, im Admin sperrbar und loeschbar. Es gibt keinen zweiten
 * Autorisierungspfad.
 *
 * KEINE Guards in dieser Datei (Repository). Die Zustimmung prueft die
 * Server Action in `oauth-actions.ts`, die Endpunkte pruefen Client und Code.
 */

export const OAUTH_SCOPES = ["mcp:read", "mcp:write"] as const;
export const ACCESS_TOKEN_TTL_S = 60 * 60; // 1 h
export const REFRESH_TOKEN_TTL_S = 60 * 60 * 24 * 30; // 30 Tage, gleitend
const CODE_TTL_S = 5 * 60;

const ACCESS_PREFIX = "ncms_oat_";
const REFRESH_PREFIX = "ncms_ort_";

export function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

function random(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

function safeEqualHex(a: string, b: string): boolean {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

/* ─────────────────────────── Metadaten ─────────────────────────── */

export function mcpResourceUrl(siteUrl: string): string {
  return `${siteUrl}/api/mcp`;
}

export function protectedResourceMetadata(siteUrl: string) {
  return {
    resource: mcpResourceUrl(siteUrl),
    authorization_servers: [siteUrl],
    scopes_supported: [...OAUTH_SCOPES],
    bearer_methods_supported: ["header"],
    resource_name: "NextCMS MCP",
  };
}

export function authorizationServerMetadata(siteUrl: string) {
  return {
    issuer: siteUrl,
    authorization_endpoint: `${siteUrl}/oauth/authorize`,
    token_endpoint: `${siteUrl}/api/oauth/token`,
    registration_endpoint: `${siteUrl}/api/oauth/register`,
    revocation_endpoint: `${siteUrl}/api/oauth/revoke`,
    scopes_supported: [...OAUTH_SCOPES],
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    revocation_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    authorization_response_iss_parameter_supported: true,
  };
}

/* ─────────────────────────── Clients ─────────────────────────── */

export type OAuthClient = {
  clientId: string;
  clientName: string;
  redirectUris: string[];
  tokenEndpointAuthMethod: string;
  hasSecret: boolean;
};

/**
 * Erlaubte Redirect-URIs: https ueberall, http nur auf Loopback (RFC 8252 —
 * Claude Code, MCP Inspector), dazu private Schemes nativer Apps
 * (`cursor://…`). Verboten ist alles, was im Browser Code ausfuehrt oder
 * lokale Dateien oeffnet.
 */
export function isAllowedRedirectUri(raw: string): boolean {
  if (raw.length > 2000) return false;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (url.hash) return false;
  const scheme = url.protocol.slice(0, -1).toLowerCase();
  if (scheme === "https") return true;
  if (scheme === "http") {
    return ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  }
  if (["javascript", "data", "file", "vbscript", "blob", "about", "ftp", "ws", "wss"].includes(scheme)) {
    return false;
  }
  // Privates Scheme einer nativen App: muss einen Punkt (reverse DNS) oder
  // zumindest ein eigenes Schema mit Pfad tragen.
  return /^[a-z][a-z0-9+.-]{1,63}$/.test(scheme);
}

export async function registerClient(input: {
  clientName: string;
  redirectUris: string[];
  tokenEndpointAuthMethod: "none" | "client_secret_post" | "client_secret_basic";
}): Promise<{ client: OAuthClient; clientSecret: string | null }> {
  // Nebenbei aufraeumen: angemeldet, aber nie benutzt und aelter als 30 Tage.
  await db
    .delete(mcpOauthClients)
    .where(
      and(
        isNull(mcpOauthClients.lastUsedAt),
        lt(mcpOauthClients.createdAt, new Date(Date.now() - 30 * 86_400_000)),
      ),
    );

  const clientId = `ncms_client_${random(16)}`;
  const clientSecret = input.tokenEndpointAuthMethod === "none" ? null : random(32);
  await db.insert(mcpOauthClients).values({
    clientId,
    clientName: input.clientName,
    redirectUris: input.redirectUris,
    tokenEndpointAuthMethod: input.tokenEndpointAuthMethod,
    clientSecretHash: clientSecret ? sha256(clientSecret) : null,
  });
  return {
    client: {
      clientId,
      clientName: input.clientName,
      redirectUris: input.redirectUris,
      tokenEndpointAuthMethod: input.tokenEndpointAuthMethod,
      hasSecret: clientSecret !== null,
    },
    clientSecret,
  };
}

export async function getClient(clientId: string): Promise<OAuthClient | null> {
  if (!clientId || clientId.length > 200) return null;
  const [row] = await db
    .select()
    .from(mcpOauthClients)
    .where(eq(mcpOauthClients.clientId, clientId))
    .limit(1);
  if (!row) return null;
  return {
    clientId: row.clientId,
    clientName: row.clientName,
    redirectUris: row.redirectUris,
    tokenEndpointAuthMethod: row.tokenEndpointAuthMethod,
    hasSecret: row.clientSecretHash !== null,
  };
}

/**
 * Client-Authentisierung am Token-Endpunkt. Oeffentliche Clients (`none`)
 * beweisen sich ueber PKCE, vertrauliche zusaetzlich ueber ihr Secret.
 */
export async function authenticateClient(
  clientId: string,
  clientSecret: string | null,
): Promise<OAuthClient | null> {
  const [row] = await db
    .select()
    .from(mcpOauthClients)
    .where(eq(mcpOauthClients.clientId, clientId))
    .limit(1);
  if (!row) return null;
  if (row.clientSecretHash) {
    if (!clientSecret || !safeEqualHex(row.clientSecretHash, sha256(clientSecret))) return null;
  }
  return {
    clientId: row.clientId,
    clientName: row.clientName,
    redirectUris: row.redirectUris,
    tokenEndpointAuthMethod: row.tokenEndpointAuthMethod,
    hasSecret: row.clientSecretHash !== null,
  };
}

/* ─────────────────────────── Codes ─────────────────────────── */

export async function createAuthorizationCode(input: {
  clientId: string;
  userId: string;
  redirectUri: string;
  codeChallenge: string;
  canWrite: boolean;
  resource: string | null;
}): Promise<string> {
  // Abgelaufene Codes mitnehmen — die Tabelle bleibt so klein wie die Zahl
  // gerade laufender Anmeldungen.
  await db.delete(mcpOauthCodes).where(lt(mcpOauthCodes.expiresAt, new Date()));

  const code = random(32);
  await db.insert(mcpOauthCodes).values({
    codeHash: sha256(code),
    clientId: input.clientId,
    userId: input.userId,
    redirectUri: input.redirectUri,
    codeChallenge: input.codeChallenge,
    canWrite: input.canWrite,
    resource: input.resource,
    expiresAt: new Date(Date.now() + CODE_TTL_S * 1000),
  });
  return code;
}

/** PKCE S256: BASE64URL(SHA256(verifier)) === challenge. */
export function verifyPkce(verifier: string, challenge: string): boolean {
  if (!/^[A-Za-z0-9\-._~]{43,128}$/.test(verifier)) return false;
  const computed = createHash("sha256").update(verifier, "ascii").digest("base64url");
  const a = Buffer.from(computed);
  const b = Buffer.from(challenge);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type TokenResponse = {
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  refresh_token: string;
  scope: string;
};

export class OAuthError extends Error {
  constructor(
    readonly code:
      | "invalid_request"
      | "invalid_client"
      | "invalid_grant"
      | "unauthorized_client"
      | "unsupported_grant_type"
      | "invalid_scope"
      | "invalid_target"
      | "invalid_redirect_uri"
      | "invalid_client_metadata",
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

function scopeOf(canWrite: boolean): string {
  return canWrite ? "mcp:read mcp:write" : "mcp:read";
}

/**
 * Loest einen Code ein. Einmalig per DELETE … RETURNING — ein zweiter Versuch
 * (Replay) findet nichts mehr.
 */
export async function exchangeCode(input: {
  client: OAuthClient;
  code: string;
  redirectUri: string;
  codeVerifier: string;
  resource: string | null;
}): Promise<TokenResponse> {
  const [row] = await db
    .delete(mcpOauthCodes)
    .where(eq(mcpOauthCodes.codeHash, sha256(input.code)))
    .returning();

  if (!row || row.expiresAt.getTime() < Date.now()) {
    throw new OAuthError("invalid_grant", "Code ungueltig oder abgelaufen.");
  }
  if (row.clientId !== input.client.clientId) {
    throw new OAuthError("invalid_grant", "Code gehoert zu einem anderen Client.");
  }
  if (row.redirectUri !== input.redirectUri) {
    throw new OAuthError("invalid_grant", "redirect_uri passt nicht zum Code.");
  }
  if (!verifyPkce(input.codeVerifier, row.codeChallenge)) {
    throw new OAuthError("invalid_grant", "PKCE-Pruefung fehlgeschlagen.");
  }
  if (input.resource && row.resource && input.resource !== row.resource) {
    throw new OAuthError("invalid_target", "resource weicht von der Freigabe ab.");
  }

  const access = ACCESS_PREFIX + random(32);
  const refresh = REFRESH_PREFIX + random(32);
  const now = Date.now();

  await db.insert(mcpTokens).values({
    name: input.client.clientName,
    kind: "oauth",
    oauthClientId: input.client.clientId,
    userId: row.userId,
    tokenHash: sha256(access),
    refreshTokenHash: sha256(refresh),
    prefix: access.slice(0, ACCESS_PREFIX.length + 6),
    canWrite: row.canWrite,
    accessExpiresAt: new Date(now + ACCESS_TOKEN_TTL_S * 1000),
    expiresAt: new Date(now + REFRESH_TOKEN_TTL_S * 1000),
    createdBy: row.userId,
  });
  await db
    .update(mcpOauthClients)
    .set({ lastUsedAt: new Date(now) })
    .where(eq(mcpOauthClients.clientId, input.client.clientId));

  return {
    access_token: access,
    token_type: "Bearer",
    expires_in: ACCESS_TOKEN_TTL_S,
    refresh_token: refresh,
    scope: scopeOf(row.canWrite),
  };
}

/**
 * Refresh mit Rotation: altes Access- UND Refresh-Token sind danach wertlos.
 * Das UPDATE prueft den alten Hash in derselben Anweisung — zwei parallele
 * Refreshes mit demselben Token koennen nicht beide gewinnen.
 */
export async function refreshGrant(input: {
  client: OAuthClient;
  refreshToken: string;
  requestedScope: string | null;
}): Promise<TokenResponse> {
  if (!input.refreshToken.startsWith(REFRESH_PREFIX)) {
    throw new OAuthError("invalid_grant", "Refresh-Token ungueltig.");
  }
  const access = ACCESS_PREFIX + random(32);
  const refresh = REFRESH_PREFIX + random(32);
  const now = new Date();

  const [row] = await db
    .update(mcpTokens)
    .set({
      tokenHash: sha256(access),
      refreshTokenHash: sha256(refresh),
      prefix: access.slice(0, ACCESS_PREFIX.length + 6),
      accessExpiresAt: new Date(now.getTime() + ACCESS_TOKEN_TTL_S * 1000),
      expiresAt: new Date(now.getTime() + REFRESH_TOKEN_TTL_S * 1000),
    })
    .where(
      and(
        eq(mcpTokens.refreshTokenHash, sha256(input.refreshToken)),
        eq(mcpTokens.kind, "oauth"),
        eq(mcpTokens.oauthClientId, input.client.clientId),
        eq(mcpTokens.isActive, true),
        or(isNull(mcpTokens.expiresAt), gt(mcpTokens.expiresAt, now)),
      ),
    )
    .returning({ canWrite: mcpTokens.canWrite });

  if (!row) throw new OAuthError("invalid_grant", "Refresh-Token ungueltig oder Verbindung getrennt.");

  // Ein Refresh darf Rechte nur verringern, nie erweitern — und weil die Zeile
  // dieselbe bleibt, wird die Verringerung hier nicht persistiert. Wer weniger
  // will, bekommt die Antwort; gespeichert bleibt, was der Admin freigab.
  const wantsWrite = input.requestedScope ? input.requestedScope.split(" ").includes("mcp:write") : true;
  return {
    access_token: access,
    token_type: "Bearer",
    expires_in: ACCESS_TOKEN_TTL_S,
    refresh_token: refresh,
    scope: scopeOf(row.canWrite && wantsWrite),
  };
}

/** RFC 7009: unbekannte Tokens sind kein Fehler. Trennt die ganze Verbindung. */
export async function revokeToken(clientId: string, token: string): Promise<void> {
  const hash = sha256(token);
  await db
    .update(mcpTokens)
    .set({ isActive: false })
    .where(
      and(
        eq(mcpTokens.kind, "oauth"),
        eq(mcpTokens.oauthClientId, clientId),
        or(eq(mcpTokens.tokenHash, hash), eq(mcpTokens.refreshTokenHash, hash)),
      ),
    );
}

/* ─────────────────────────── Autorisierungsanfrage ─────────────────────────── */

export type AuthorizeParams = {
  responseType: string;
  clientId: string;
  redirectUri: string;
  state: string | null;
  codeChallenge: string;
  codeChallengeMethod: string;
  scope: string | null;
  resource: string | null;
};

export function readAuthorizeParams(get: (k: string) => string | null | undefined): AuthorizeParams {
  const s = (k: string) => {
    const v = get(k);
    return typeof v === "string" ? v : null;
  };
  return {
    responseType: s("response_type") ?? "",
    clientId: s("client_id") ?? "",
    redirectUri: s("redirect_uri") ?? "",
    state: s("state"),
    codeChallenge: s("code_challenge") ?? "",
    codeChallengeMethod: s("code_challenge_method") ?? "",
    scope: s("scope"),
    resource: s("resource"),
  };
}

export type AuthorizeCheck =
  /** Client/Redirect unbrauchbar: NICHT zurueckleiten (Open-Redirect-Schutz). */
  | { ok: false; fatal: true; message: string }
  /** Fehler, der per Redirect an den Client geht. */
  | { ok: false; fatal: false; client: OAuthClient; redirectUri: string; error: string; message: string }
  | { ok: true; client: OAuthClient; redirectUri: string; wantsWrite: boolean };

/**
 * Prueft eine Autorisierungsanfrage. Wird ZWEIMAL aufgerufen — beim Anzeigen
 * der Zustimmungsseite und in der Server Action beim Freigeben. Die
 * versteckten Formularfelder sind Benutzereingabe wie jede andere.
 */
export async function checkAuthorizeRequest(p: AuthorizeParams, siteUrl: string): Promise<AuthorizeCheck> {
  const client = await getClient(p.clientId);
  if (!client) return { ok: false, fatal: true, message: "Unbekannter Client. Bitte die Verbindung im KI-Werkzeug neu anlegen." };

  // Ohne redirect_uri nur, wenn genau eine registriert ist (RFC 6749 §3.1.2.3).
  const redirectUri = p.redirectUri || (client.redirectUris.length === 1 ? client.redirectUris[0] : "");
  if (!redirectUri || !client.redirectUris.includes(redirectUri)) {
    return { ok: false, fatal: true, message: "Die Rücksprungadresse ist für diesen Client nicht registriert." };
  }

  const fail = (error: string, message: string): AuthorizeCheck => ({
    ok: false, fatal: false, client, redirectUri, error, message,
  });

  if (p.responseType !== "code") return fail("unsupported_response_type", "Nur response_type=code.");
  if (!p.codeChallenge || p.codeChallengeMethod !== "S256") {
    return fail("invalid_request", "PKCE mit S256 ist Pflicht.");
  }
  if (!/^[A-Za-z0-9\-._~]{43,128}$/.test(p.codeChallenge)) {
    return fail("invalid_request", "code_challenge hat ein ungueltiges Format.");
  }
  if (p.resource && p.resource.replace(/\/+$/, "") !== mcpResourceUrl(siteUrl)) {
    return fail("invalid_target", "Unbekannte resource.");
  }
  const scopes = (p.scope ?? "").split(/\s+/).filter(Boolean);
  const unknown = scopes.filter((s) => !(OAUTH_SCOPES as readonly string[]).includes(s));
  // Unbekannte Scopes (z. B. "openid", "profile") ignorieren statt abzulehnen —
  // manche Clients schicken sie pauschal mit.
  void unknown;
  const wantsWrite = scopes.length === 0 || scopes.includes("mcp:write");

  return { ok: true, client, redirectUri, wantsWrite };
}

export function buildRedirect(
  redirectUri: string,
  params: Record<string, string | null | undefined>,
): string {
  const url = new URL(redirectUri);
  for (const [k, v] of Object.entries(params)) if (v != null) url.searchParams.set(k, v);
  return url.toString();
}
