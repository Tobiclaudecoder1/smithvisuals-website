"use server";

import { revalidatePath } from "next/cache";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  createMcpToken,
  deleteMcpToken,
  listMcpTokens,
  setMcpTokenActive,
  type McpTokenRow,
} from "./tokens";
import { getUndoPayload, listAuditEntries, markUndone, type AuditRow } from "./audit";
import { applyUndo } from "./undo";

/**
 * Server Actions der MCP-Verwaltung.
 *
 * Jeder Export startet mit `requireMcpAdmin()`. Das ist keine Kosmetik: eine
 * `"use server"`-Funktion ist ein eigener POST-Endpunkt, erreichbar fuer jeden,
 * der die ID errät — ein Layout schuetzt sie nicht. `pnpm check guards` erzwingt
 * das ueber den Call-Graph.
 *
 * Zusaetzlich das Modul-Gate: ist die Schnittstelle aus, laesst sich auch kein
 * Token dafuer anlegen.
 */
async function requireMcpAdmin(): Promise<void> {
  await requireAdminAccess();
  if (!(await getModuleConfig()).mcp) {
    throw new Error("Das Modul \u201eKI-Schnittstelle\u201c ist deaktiviert.");
  }
}

export async function loadMcpTokens(): Promise<McpTokenRow[]> {
  await requireMcpAdmin();
  return listMcpTokens();
}

export async function loadMcpAudit(limit = 100): Promise<AuditRow[]> {
  await requireMcpAdmin();
  return listAuditEntries(limit);
}

export async function createTokenAction(formData: FormData): Promise<{
  error: string | null;
  plaintext?: string;
}> {
  await requireMcpAdmin();

  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Bitte einen Namen vergeben." };

  const canWrite = formData.get("canWrite") === "on";
  const daysRaw = String(formData.get("expiresInDays") ?? "").trim();
  const days = daysRaw ? Number(daysRaw) : 0;
  if (daysRaw && (!Number.isFinite(days) || days < 1)) {
    return { error: "Gültigkeit muss eine Zahl von Tagen sein." };
  }

  try {
    const { plaintext } = await createMcpToken({
      name,
      canWrite,
      expiresAt: days ? new Date(Date.now() + days * 86_400_000) : null,
      createdBy: "admin",
    });
    revalidatePath("/admin/mcp");
    return { error: null, plaintext };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Anlegen fehlgeschlagen." };
  }
}

export async function toggleTokenAction(id: string, isActive: boolean): Promise<{ error: string | null }> {
  await requireMcpAdmin();
  try {
    await setMcpTokenActive(id, isActive);
    revalidatePath("/admin/mcp");
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Ändern fehlgeschlagen." };
  }
}

export async function deleteTokenAction(id: string): Promise<{ error: string | null }> {
  await requireMcpAdmin();
  try {
    await deleteMcpToken(id);
    revalidatePath("/admin/mcp");
    return { error: null };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Löschen fehlgeschlagen." };
  }
}

/** Nimmt genau eine protokollierte Änderung zurück. */
export async function undoAction(auditId: string): Promise<{ error: string | null }> {
  await requireMcpAdmin();

  const payload = await getUndoPayload(auditId);
  if (!payload) {
    return { error: "Dieser Eintrag ist nicht (mehr) zurücknehmbar." };
  }

  const { error } = await applyUndo(payload);
  if (error) return { error };

  await markUndone(auditId, "admin");
  revalidatePath("/admin/mcp");
  return { error: null };
}
