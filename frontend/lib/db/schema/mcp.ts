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
