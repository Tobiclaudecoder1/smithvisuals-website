"use server";

import { revalidatePath } from "next/cache";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { invalidateRedirectCache, validateRedirectInput } from "./lookup";
import {
  createRedirect,
  deleteRedirect,
  updateRedirect,
  type RedirectRow,
} from "./repository";

export type RedirectFormValues = {
  source: string;
  destination: string;
  statusCode: number;
  isActive: boolean;
  note: string;
};

export type ActionResult = { error: string | null };

/** Nach jeder Änderung: Modul-Cache leeren, damit der Proxy sofort neu lädt. */
function afterWrite() {
  invalidateRedirectCache();
  revalidatePath("/admin/redirects");
}

/** Rohe DB-Fehler nie durchreichen — 23505 ist die UNIQUE-Verletzung auf source. */
function toMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object" && "code" in err && err.code === "23505") {
    return "Für diese Quelle gibt es bereits eine Weiterleitung.";
  }
  if (err && typeof err === "object" && "code" in err && err.code === "23514") {
    return "Statuscode muss 301, 302, 307 oder 308 sein.";
  }
  console.error("[redirects] Schreibvorgang fehlgeschlagen:", err);
  return fallback;
}

export async function saveRedirectAction(
  id: number | null,
  values: RedirectFormValues,
): Promise<ActionResult> {
  await requireAdminAccess();

  const parsed = validateRedirectInput(values);
  if (parsed.error !== null) return { error: parsed.error };

  try {
    if (id === null) {
      await createRedirect(parsed.value);
    } else {
      await updateRedirect(id, parsed.value);
    }
    afterWrite();
    return { error: null };
  } catch (err) {
    return { error: toMessage(err, "Speichern fehlgeschlagen") };
  }
}

export async function toggleRedirectAction(
  id: number,
  isActive: boolean,
): Promise<ActionResult> {
  await requireAdminAccess();
  try {
    await updateRedirect(id, { isActive });
    afterWrite();
    return { error: null };
  } catch (err) {
    return { error: toMessage(err, "Aktualisierung fehlgeschlagen") };
  }
}

export async function deleteRedirectAction(id: number): Promise<ActionResult> {
  await requireAdminAccess();
  try {
    await deleteRedirect(id);
    afterWrite();
    return { error: null };
  } catch (err) {
    return { error: toMessage(err, "Löschen fehlgeschlagen") };
  }
}

export type { RedirectRow };
