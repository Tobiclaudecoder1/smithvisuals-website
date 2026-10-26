import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { redirects } from "@/lib/db/schema/redirects";

/**
 * Autorisierung: dieses Modul prüft nichts. Alle Schreibpfade laufen über
 * `lib/redirects/actions.ts`, und jede Action dort beginnt mit
 * `requireAdminAccess()`. Der öffentliche Lesepfad (Proxy) liegt in
 * `lookup.ts` und liest ausschließlich `is_active`-Zeilen.
 * Werte kommen bereits normalisiert/validiert aus `validateRedirectInput()`.
 */

export type RedirectRow = typeof redirects.$inferSelect;

export type RedirectInput = {
  source: string;
  destination: string;
  statusCode: number;
  isActive: boolean;
  note: string | null;
};

export async function getRedirects(): Promise<RedirectRow[]> {
  return db.select().from(redirects).orderBy(asc(redirects.source));
}

export async function createRedirect(input: RedirectInput): Promise<RedirectRow> {
  const [row] = await db.insert(redirects).values(input).returning();
  return row;
}

export async function updateRedirect(
  id: number,
  patch: Partial<RedirectInput>,
): Promise<RedirectRow> {
  // updated_at pflegt der `set_updated_at`-Trigger der Tabelle.
  const [row] = await db.update(redirects).set(patch).where(eq(redirects.id, id)).returning();
  if (!row) throw new Error(`Weiterleitung ${id} nicht gefunden`);
  return row;
}

export async function deleteRedirect(id: number): Promise<void> {
  await db.delete(redirects).where(eq(redirects.id, id));
}
