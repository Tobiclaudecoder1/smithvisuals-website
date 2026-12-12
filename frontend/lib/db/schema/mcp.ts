import { pgTable, uuid, text, boolean, integer, jsonb, timestamp, index } from "drizzle-orm/pg-core";

/**
 * Zugangstoken für den MCP-Endpunkt (`/api/mcp`).
 *
 * Der Klartext wird NIE gespeichert — nur ein SHA-256-Hash. Beim Anlegen ist er
 * genau einmal sichtbar; danach ist er weg, wie bei jedem anständigen API-Key.
 * `prefix` sind die ersten acht Zeichen, damit sich ein Token in der Liste
 * wiedererkennen lässt, ohne dass die Liste selbst ein Geheimnis ist.
 *
 * Ein Token entspricht dem Zugriffsniveau eines Admins. Es gibt bewusst keine
 * feinere Rechteabstufung: die Werkzeuge sind grob und sicher geschnitten
 * (Inhalte pflegen), nicht fein und mächtig (kein SQL, keine Dateien).
 */
export const mcpTokens = pgTable("mcp_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  tokenHash: text("token_hash").notNull().unique(),
  prefix: text("prefix").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  /** Nur schreibende Werkzeuge sperren, ohne das Token zu löschen. */
  canWrite: boolean("can_write").notNull().default(true),
  /**
   * `manual` = im Admin angelegt, Klartext einmal angezeigt.
   * `oauth`  = durch eine OAuth-Freigabe entstanden (ChatGPT, Claude …). Die
   * Zeile ist dann die *Verbindung*: `token_hash` ist das aktuelle
   * Access-Token, `refresh_token_hash` das aktuelle Refresh-Token, beide
   * rotieren bei jedem Refresh in derselben Zeile. Sperren/Löschen im Admin
   * trennt die Verbindung — genau wie bei einem manuellen Token.
   */
  kind: text("kind").notNull().default("manual"),
  /** Nur `oauth`: der registrierte Client (kein FK — Clients werden aufgeräumt). */
  oauthClientId: text("oauth_client_id"),
  /** Nur `oauth`: wer die Freigabe erteilt hat (better-auth user.id). */
  userId: text("user_id"),
  refreshTokenHash: text("refresh_token_hash").unique(),
  /** Nur `oauth`: Ablauf des Access-Tokens. `expires_at` ist der der Verbindung. */
  accessExpiresAt: timestamp("access_expires_at", { withTimezone: true }),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdBy: text("created_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Protokoll jedes MCP-Aufrufs — und die Grundlage der Rücknahme.
 *
 * `before` trägt den Zustand VOR der Änderung, in genau der Form, die der
 * zugehörige Undo-Handler wieder einspielen kann. Nur Zeilen mit `before`
 * sind rücknehmbar; Lesezugriffe stehen mit `before = null` drin.
 *
 * Das ist deshalb billig, weil hier alles Daten sind: eine Version zurück ist
 * ein UPDATE, kein Deployment. Nachträglich liesse es sich kaum einbauen — man
 * hätte den Vorzustand dann schon überschrieben.
 */
export const mcpAuditLog = pgTable(
  "mcp_audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Kein FK: das Protokoll überlebt das Löschen seines Tokens. */
    tokenId: uuid("token_id"),
    tokenName: text("token_name"),
    tool: text("tool"),
    /** Menschenlesbar, für die Liste im Admin. */
    summary: text("summary"),
    /** Womit gearbeitet wurde, z. B. "page:home" oder "component:hero_3". */
    target: text("target"),
    /** SHA-256 der Argumente. Die Argumente selbst können Kundendaten sein. */
    argsHash: text("args_hash"),
    ok: boolean("ok").notNull().default(true),
    error: text("error"),
    responseMs: integer("response_ms"),
    ip: text("ip"),
    /** Zustand vor der Änderung. `null` = nichts zu revidieren. */
    before: jsonb("before"),
    /** Was geschrieben wurde — nur zur Anzeige. */
    after: jsonb("after"),
    undoneAt: timestamp("undone_at", { withTimezone: true }),
    undoneBy: text("undone_by"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("mcp_audit_log_created_at_idx").on(t.createdAt.desc()),
    index("mcp_audit_log_token_idx").on(t.tokenId),
  ],
);

/**
 * Per Dynamic Client Registration (RFC 7591) angemeldete OAuth-Clients.
 *
 * Anmelden darf sich jeder — das ist bei DCR so gewollt und harmlos: ein
 * Client ist nur ein Name plus erlaubte Redirect-URIs. Zugriff entsteht erst,
 * wenn ein Admin auf der Zustimmungsseite freigibt.
 */
export const mcpOauthClients = pgTable("mcp_oauth_clients", {
  clientId: text("client_id").primaryKey(),
  /** SHA-256, nur bei vertraulichen Clients (client_secret_post/basic). */
  clientSecretHash: text("client_secret_hash"),
  clientName: text("client_name").notNull(),
  redirectUris: jsonb("redirect_uris").$type<string[]>().notNull(),
  tokenEndpointAuthMethod: text("token_endpoint_auth_method").notNull().default("none"),
  lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * Autorisierungscodes — einmalig, kurzlebig (5 min), gehasht.
 * Eingelöst wird per `DELETE … RETURNING`: zwei parallele Einlösungen
 * desselben Codes können nicht beide gewinnen.
 */
export const mcpOauthCodes = pgTable(
  "mcp_oauth_codes",
  {
    codeHash: text("code_hash").primaryKey(),
    clientId: text("client_id").notNull(),
    userId: text("user_id").notNull(),
    redirectUri: text("redirect_uri").notNull(),
    codeChallenge: text("code_challenge").notNull(),
    canWrite: boolean("can_write").notNull(),
    resource: text("resource"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("mcp_oauth_codes_expires_idx").on(t.expiresAt)],
);
