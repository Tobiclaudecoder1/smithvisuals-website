import { and, desc, eq, notInArray, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pages as pagesTable, pageRevisions } from "@/lib/db/schema/pages";
import { user as authUser } from "@/lib/db/schema/auth";
import { normalizeJsonObject } from "@/lib/page-builder/props-helpers";
import { revalidateBuilderRoutes } from "@/lib/page-builder/cache";

// ---------------------------------------------------------------------------
// Versionsverlauf der Seiten-Props. Jeder Save schreibt den BISHERIGEN Stand
// als Revision weg — in derselben Transaktion wie das Update, damit nie eine
// Revision ohne Save entsteht (oder umgekehrt).
//
// Autorisierung: dieses Modul prüft nichts. Aufrufer sind Server Actions, die
// selbst mit `requireAdminAccess()` beginnen.
// ---------------------------------------------------------------------------

/** Fixes Limit 20, konfigurierbar erst wenn jemand fragt. */
export const REVISION_KEEP = 20;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

export type PageProps = {
  defaultProps: Record<string, unknown>;
  defaultPropsI18n: Record<string, unknown>;
};

export type RevisionListRow = {
  id: number;
  label: string | null;
  createdAt: string;
  userName: string | null;
};

/** Stabiler JSON-Vergleich — die Key-Reihenfolge aus jsonb ist bedeutungslos. */
export function jsonEqual(a: unknown, b: unknown): boolean {
  return stableJson(a) === stableJson(b);
}

function stableJson(value: unknown): string {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value) ?? "null";
  }
  if (Array.isArray(value)) {
    return `[${value.map(stableJson).join(",")}]`;
  }
  const obj = value as Record<string, unknown>;
  return `{${Object.keys(obj)
    .sort()
    .map((k) => `${JSON.stringify(k)}:${stableJson(obj[k])}`)
    .join(",")}}`;
}

function stamp() {
  return new Date().toISOString().slice(0, 16).replace("T", " ");
}

/**
 * Bisherigen Stand als Revision sichern, neuen Stand schreiben, alte
 * Revisionen kappen — alles in `tx`. Ohne inhaltliche Änderung passiert
 * nichts (kein Save-Rauschen im Verlauf).
 */
async function snapshotAndUpdate(
  tx: Tx,
  pageId: number,
  current: PageProps,
  next: PageProps,
  createdBy: string | null,
  label: string,
): Promise<boolean> {
  if (
    jsonEqual(current.defaultProps, next.defaultProps) &&
    jsonEqual(current.defaultPropsI18n, next.defaultPropsI18n)
  ) {
    return false;
  }

  await tx.insert(pageRevisions).values({
    pageId,
    defaultProps: current.defaultProps,
    defaultPropsI18n: current.defaultPropsI18n,
    label,
    createdBy,
  });

  await tx
    .update(pagesTable)
    .set({ defaultProps: next.defaultProps, defaultPropsI18n: next.defaultPropsI18n })
    .where(eq(pagesTable.id, pageId));

  // Retention: nur die jüngsten REVISION_KEEP behalten, sonst wächst die
  // Tabelle mit jedem Save unbegrenzt.
  const keep = tx
    .select({ id: pageRevisions.id })
    .from(pageRevisions)
    .where(eq(pageRevisions.pageId, pageId))
    .orderBy(desc(pageRevisions.createdAt), desc(pageRevisions.id))
    .limit(REVISION_KEEP);

  await tx
    .delete(pageRevisions)
    .where(and(eq(pageRevisions.pageId, pageId), notInArray(pageRevisions.id, keep)));

  return true;
}

function toPageProps(row: { defaultProps: unknown; defaultPropsI18n: unknown }): PageProps {
  return {
    defaultProps: normalizeJsonObject(row.defaultProps),
    defaultPropsI18n: normalizeJsonObject(row.defaultPropsI18n),
  };
}

/**
 * Einziger Schreibpfad für `pages.default_props` / `default_props_i18n` aus
 * dem Editor. `compute` bekommt den aktuellen Stand (Zeile ist bis zum Commit
 * gesperrt) und liefert die zu ändernden Felder.
 */
export async function updatePageProps(
  slug: string,
  createdBy: string | null,
  compute: (current: PageProps) => Partial<PageProps>,
): Promise<{ error: string | null }> {
  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({
        id: pagesTable.id,
        defaultProps: pagesTable.defaultProps,
        defaultPropsI18n: pagesTable.defaultPropsI18n,
      })
      .from(pagesTable)
      .where(eq(pagesTable.slug, slug))
      .limit(1)
      .for("update");
    if (!row) return { error: `Seite "${slug}" nicht gefunden.` };

    const current = toPageProps(row);
    await snapshotAndUpdate(
      tx,
      row.id,
      current,
      { ...current, ...compute(current) },
      createdBy,
      `vor Speichern ${stamp()}`,
    );
    return { error: null };
  });
}

export async function listRevisions(pageId: number): Promise<RevisionListRow[]> {
  const rows = await db
    .select({
      id: pageRevisions.id,
      label: pageRevisions.label,
      createdAt: pageRevisions.createdAt,
      userName: authUser.name,
    })
    .from(pageRevisions)
    // created_by ist text (kein FK, damit eine gelöschte Person die Revision
    // nicht mitnimmt) — auth_user.id ist uuid, daher der Cast.
    .leftJoin(authUser, sql`${authUser.id}::text = ${pageRevisions.createdBy}`)
    .where(eq(pageRevisions.pageId, pageId))
    .orderBy(desc(pageRevisions.createdAt), desc(pageRevisions.id))
    .limit(REVISION_KEEP);

  return rows.map((r) => ({
    id: r.id,
    label: r.label,
    createdAt: r.createdAt.toISOString(),
    userName: r.userName,
  }));
}

export async function getRevision(id: number) {
  const [row] = await db
    .select()
    .from(pageRevisions)
    .where(eq(pageRevisions.id, id))
    .limit(1);
  return row ?? null;
}

/**
 * Alten Stand zurückschreiben. Der AKTUELLE Stand wandert dabei selbst in den
 * Verlauf — ein Restore lässt sich damit wieder rücknehmen.
 */
export async function restoreRevision(
  id: number,
  userId: string | null,
): Promise<{ error: string | null }> {
  const result = await db.transaction(async (tx) => {
    const [rev] = await tx
      .select({
        pageId: pageRevisions.pageId,
        defaultProps: pageRevisions.defaultProps,
        defaultPropsI18n: pageRevisions.defaultPropsI18n,
      })
      .from(pageRevisions)
      .where(eq(pageRevisions.id, id))
      .limit(1);
    if (!rev) return { error: "Version nicht gefunden.", slug: null };

    const [page] = await tx
      .select({
        id: pagesTable.id,
        slug: pagesTable.slug,
        defaultProps: pagesTable.defaultProps,
        defaultPropsI18n: pagesTable.defaultPropsI18n,
      })
      .from(pagesTable)
      .where(eq(pagesTable.id, rev.pageId))
      .limit(1)
      .for("update");
    if (!page) return { error: "Seite nicht gefunden.", slug: null };

    await snapshotAndUpdate(
      tx,
      page.id,
      toPageProps(page),
      toPageProps(rev),
      userId,
      `vor Wiederherstellen ${stamp()}`,
    );
    return { error: null, slug: page.slug };
  });

  if (result.slug) revalidateBuilderRoutes(result.slug);
  return { error: result.error };
}
