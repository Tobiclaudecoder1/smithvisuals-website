import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { and, desc, eq, isNull, or, gt } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { mcpTokens } from "@/lib/db/schema";

/**
 * Token-Verwaltung fuer den MCP-Endpunkt.
 *
 * Gespeichert wird ausschliesslich der SHA-256-Hash. Der Klartext existiert
 * genau einmal — im Moment des Anlegens — und danach nirgends mehr. Wer ihn
 * verliert, erzeugt ein neues Token; es gibt bewusst keinen Weg, ihn wieder
 * anzuzeigen.
 *
 * Warum SHA-256 und nicht bcrypt/argon2: ein API-Token ist 32 zufaellige Bytes,
 * kein von Menschen gewaehltes Passwort. Es gibt nichts zu erraten, also
 * braucht es auch keine kuenstliche Verlangsamung — die wuerde hier nur jeden
 * Request teuer machen.
 */

const PREFIX = "ncms_";
const TOKEN_BYTES = 32;

function hashToken(plain: string): string {
  return createHash("sha256").update(plain, "utf8").digest("hex");
}

/** Vergleicht zwei Hex-Hashes zeitkonstant. */
function hashEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export type McpTokenRow = {
  id: string;
  name: string;
  prefix: string;
  isActive: boolean;
  canWrite: boolean;
  /** "manual" = im Admin erzeugt, "oauth" = per Verbinden-Knopf freigegeben. */
  kind: "manual" | "oauth";
  lastUsedAt: string | null;
  expiresAt: string | null;
  createdAt: string;
};

function toRow(r: typeof mcpTokens.$inferSelect): McpTokenRow {
  return {
    id: r.id,
    name: r.name,
    prefix: r.prefix,
    isActive: r.isActive,
    canWrite: r.canWrite,
    kind: r.kind === "oauth" ? "oauth" : "manual",
    lastUsedAt: r.lastUsedAt?.toISOString() ?? null,
    expiresAt: r.expiresAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
  };
}

/** Keine Guards hier — das ist ein Repository. Guards stehen in den Actions. */
export async function listMcpTokens(): Promise<McpTokenRow[]> {
  const rows = await db.select().from(mcpTokens).orderBy(desc(mcpTokens.createdAt));
  return rows.map(toRow);
}

export async function createMcpToken(opts: {
  name: string;
  canWrite: boolean;
  expiresAt?: Date | null;
  createdBy?: string | null;
}): Promise<{ row: McpTokenRow; plaintext: string }> {
  const plaintext = PREFIX + randomBytes(TOKEN_BYTES).toString("base64url");
  const [row] = await db
    .insert(mcpTokens)
    .values({
      name: opts.name.trim() || "Unbenannt",
      tokenHash: hashToken(plaintext),
      // Genug, um das Token in der Liste wiederzuerkennen, zu wenig, um daraus
      // etwas abzuleiten.
      prefix: plaintext.slice(0, PREFIX.length + 6),
      canWrite: opts.canWrite,
      expiresAt: opts.expiresAt ?? null,
      createdBy: opts.createdBy ?? null,
    })
    .returning();
  return { row: toRow(row), plaintext };
}

export async function setMcpTokenActive(id: string, isActive: boolean): Promise<void> {
  await db.update(mcpTokens).set({ isActive }).where(eq(mcpTokens.id, id));
}

export async function deleteMcpToken(id: string): Promise<void> {
  await db.delete(mcpTokens).where(eq(mcpTokens.id, id));
}

export type AuthedToken = { id: string; name: string; canWrite: boolean };

/**
 * Prueft ein Bearer-Token. `null` heisst: kein Zugang — der Aufrufer antwortet
 * mit 401 und darf NICHT verraten, woran es lag.
 *
 * Die Suche laeuft ueber den Hash (unique index), nicht ueber eine Schleife
 * durch alle Tokens; der zeitkonstante Vergleich danach ist der Guerteltrick
 * fuer den Fall, dass jemand den Index austrickst.
 */
export async function authenticateMcpToken(plain: string | null): Promise<AuthedToken | null> {
  if (!plain || !plain.startsWith(PREFIX)) return null;

  const hash = hashToken(plain);
  const now = new Date();
  const [row] = await db
    .select()
    .from(mcpTokens)
    .where(
      and(
        eq(mcpTokens.tokenHash, hash),
        eq(mcpTokens.isActive, true),
        or(isNull(mcpTokens.expiresAt), gt(mcpTokens.expiresAt, now)),
        // OAuth-Verbindungen: das Access-Token laeuft nach einer Stunde ab,
        // die Verbindung (expires_at) erst nach 30 Tagen ohne Refresh.
        or(isNull(mcpTokens.accessExpiresAt), gt(mcpTokens.accessExpiresAt, now)),
      ),
    )
    .limit(1);

  if (!row || !hashEquals(row.tokenHash, hash)) return null;

  // Fire-and-forget waere hier falsch: in einer serverlosen Umgebung friert der
  // Prozess nach der Antwort ein und der Write ginge verloren.
  // Hoechstens einmal pro Minute schreiben — sonst kostet jeder Werkzeug-
  // Aufruf eines Chat-Clients einen UPDATE mehr, ohne neue Information.
  if (!row.lastUsedAt || now.getTime() - row.lastUsedAt.getTime() > 60_000) {
    await db.update(mcpTokens).set({ lastUsedAt: now }).where(eq(mcpTokens.id, row.id));
  }

  return { id: row.id, name: row.name, canWrite: row.canWrite };
}

/** Bearer-Token aus dem Authorization-Header ziehen. */
export function bearerFromHeaders(headers: Headers): string | null {
  const raw = headers.get("authorization") ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return match?.[1]?.trim() || null;
}
