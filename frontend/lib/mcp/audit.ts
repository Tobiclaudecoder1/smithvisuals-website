import { createHash } from "node:crypto";
import { desc, eq, isNotNull, isNull, and } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { mcpAuditLog } from "@/lib/db/schema";

/**
 * Protokoll und Ruecknahme fuer MCP-Aenderungen.
 *
 * Der Kern ist `before`: der Zustand VOR der Aenderung, in genau der Form, die
 * der zugehoerige Undo-Handler wieder einspielt. Das ist hier billig, weil
 * alles Daten sind — eine Version zurueck ist ein UPDATE, kein Deployment.
 *
 * Nachtraeglich waere es nicht mehr zu haben: wer den Vorzustand nicht im
 * selben Moment festhaelt, hat ihn ueberschrieben.
 */

/**
 * Was `before` beschreibt — bestimmt, welcher Undo-Handler zustaendig ist.
 *
 * Die Namen beschreiben, was PASSIERT IST, nicht was zurueckzunehmen ist:
 * `page_section_added` heisst "ein Block kam dazu", die Ruecknahme entfernt ihn
 * wieder. Andersherum waere es beim Lesen des Protokolls verwirrend.
 */
export type UndoPayload =
  | { kind: "page_props"; slug: string; defaultProps: unknown }
  | { kind: "page_section_added"; pageSectionId: number }
  | {
      kind: "page_section_removed";
      slug: string;
      sortOrder: number;
      name: string | null;
      contents: Array<{ componentKey: string | null; instanceProps: unknown; sortOrder: number }>;
    }
  | { kind: "page_created"; slug: string }
  /**
   * Ganzes Page Document einer Builder-Seite. Bewusst der komplette Vorzustand
   * und nicht der einzelne Block: das Dokument IST die Einheit, in der die
   * Seite gespeichert wird, und ein Teil-Diff waere beim Zurueckspielen wieder
   * auf Positionen angewiesen, die sich inzwischen verschoben haben.
   */
  | { kind: "page_document"; slug: string; locale: string; document: unknown }
  /** Instanz-Props eines Blocks auf einer CODE-Seite (page_sections-Welt). */
  | { kind: "component_props"; componentsSectionId: number; instanceProps: unknown; slug: string }
  | { kind: "page_status"; slug: string; status: "draft" | "published" }
  | { kind: "setting"; key: string; value: unknown };

export type UndoKind = UndoPayload["kind"];

export type AuditEntryInput = {
  tokenId: string | null;
  tokenName: string | null;
  tool: string | null;
  summary?: string | null;
  target?: string | null;
  args?: unknown;
  ok: boolean;
  error?: string | null;
  responseMs?: number | null;
  ip?: string | null;
  before?: UndoPayload | null;
  after?: unknown;
};

/**
 * Argumente werden NICHT im Klartext protokolliert — sie koennen Kundendaten
 * tragen. Der Hash reicht, um zwei Aufrufe als gleich zu erkennen.
 */
export function hashArgs(args: unknown): string | null {
  if (args === undefined || args === null) return null;
  try {
    return createHash("sha256").update(JSON.stringify(args)).digest("hex");
  } catch {
    return null;
  }
}

export function truncateError(message: string): string {
  return message.length <= 500 ? message : message.slice(0, 497) + "…";
}

export async function recordAudit(entry: AuditEntryInput): Promise<void> {
  try {
    await db.insert(mcpAuditLog).values({
      tokenId: entry.tokenId,
      tokenName: entry.tokenName,
      tool: entry.tool,
      summary: entry.summary ?? null,
      target: entry.target ?? null,
      argsHash: hashArgs(entry.args),
      ok: entry.ok,
      error: entry.error ? truncateError(entry.error) : null,
      responseMs: entry.responseMs ?? null,
      ip: entry.ip ?? null,
      before: entry.before ?? null,
      after: entry.after ?? null,
    });
  } catch (err) {
    // Ein kaputtes Protokoll darf den Aufruf nicht scheitern lassen — aber
    // still verschwinden darf es auch nicht.
    console.error("[mcp/audit] Schreiben fehlgeschlagen:", err);
  }
}

export type AuditRow = {
  id: string;
  tokenName: string | null;
  tool: string | null;
  summary: string | null;
  target: string | null;
  ok: boolean;
  error: string | null;
  responseMs: number | null;
  undoable: boolean;
  undoneAt: string | null;
  createdAt: string;
};

export async function listAuditEntries(limit = 100): Promise<AuditRow[]> {
  const rows = await db
    .select()
    .from(mcpAuditLog)
    .orderBy(desc(mcpAuditLog.createdAt))
    .limit(Math.min(Math.max(limit, 1), 500));

  return rows.map((r) => ({
    id: r.id,
    tokenName: r.tokenName,
    tool: r.tool,
    summary: r.summary,
    target: r.target,
    ok: r.ok,
    error: r.error,
    responseMs: r.responseMs,
    undoable: r.before !== null && r.undoneAt === null && r.ok,
    undoneAt: r.undoneAt?.toISOString() ?? null,
    createdAt: r.createdAt.toISOString(),
  }));
}

/** Holt den Vorzustand eines noch nicht zurueckgenommenen Eintrags. */
export async function getUndoPayload(id: string): Promise<UndoPayload | null> {
  const [row] = await db
    .select({ before: mcpAuditLog.before })
    .from(mcpAuditLog)
    .where(and(eq(mcpAuditLog.id, id), isNull(mcpAuditLog.undoneAt), isNotNull(mcpAuditLog.before)))
    .limit(1);
  return (row?.before as UndoPayload | undefined) ?? null;
}

export async function markUndone(id: string, by: string | null): Promise<void> {
  await db
    .update(mcpAuditLog)
    .set({ undoneAt: new Date(), undoneBy: by })
    .where(eq(mcpAuditLog.id, id));
}
