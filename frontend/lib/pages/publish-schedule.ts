import { and, eq, isNotNull, lte, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db/client";
import { pages as pagesTable } from "@/lib/db/schema/pages";
import { blogPosts } from "@/lib/db/schema/blog";
import { revalidateBuilderRoutes } from "@/lib/page-builder/cache";

// ---------------------------------------------------------------------------
// Geplante Veröffentlichung: `publish_at` in der Vergangenheit + Status
// `draft` = fällig. Ausgelöst von app/api/cron/publish (Bearer-Token), nicht
// von einem Benutzer — deshalb liegt hier keine Rollenprüfung.
// ---------------------------------------------------------------------------

/** `now()` ist die Transaktionszeit der DB — keine Uhr des App-Servers. */
export const duePagesWhere = and(
  eq(pagesTable.status, "draft"),
  isNotNull(pagesTable.publishAt),
  lte(pagesTable.publishAt, sql`now()`),
);

export const duePostsWhere = and(
  eq(blogPosts.status, "draft"),
  isNotNull(blogPosts.publishAt),
  lte(blogPosts.publishAt, sql`now()`),
);

export type PublishResult = { pages: string[]; posts: string[] };

/** Nur DB, keine Cache-Invalidierung (damit der Selbstcheck sie aufrufen kann). */
export async function publishDue(): Promise<PublishResult> {
  return db.transaction(async (tx) => {
    const pageRows = await tx
      .update(pagesTable)
      .set({ status: "published" })
      .where(duePagesWhere)
      .returning({ slug: pagesTable.slug });

    const postRows = await tx
      .update(blogPosts)
      .set({
        status: "published",
        publishedAt: sql`coalesce(${blogPosts.publishedAt}, ${blogPosts.publishAt})`,
      })
      .where(duePostsWhere)
      .returning({ slug: blogPosts.slug });

    return { pages: pageRows.map((r) => r.slug), posts: postRows.map((r) => r.slug) };
  });
}

export async function publishDueContent(): Promise<PublishResult> {
  const result = await publishDue();

  for (const slug of result.pages) revalidateBuilderRoutes(slug);
  if (result.posts.length > 0) {
    revalidatePath("/blog");
    for (const slug of result.posts) revalidatePath(`/blog/${slug}`);
  }

  return result;
}

/**
 * Gespeicherten Zeitpunkt für ein `datetime-local`-Feld formatieren.
 * Bewusst in der Zeitzone des Servers — dieselbe, in der setPagePublishAt()
 * den Wert wieder einliest.
 */
export function toPublishAtInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Geplanten Zeitpunkt einer Seite setzen/leeren. `value` kommt aus einem
 * `datetime-local`-Feld ("2026-07-28T14:03"), leer = Planung entfernen.
 */
export async function setPagePublishAt(
  slug: string,
  value: string | null,
): Promise<{ error: string | null }> {
  const raw = value?.trim() ?? "";
  let publishAt: Date | null = null;
  if (raw) {
    publishAt = new Date(raw);
    if (Number.isNaN(publishAt.getTime())) return { error: "Ungültiges Datum." };
  }

  try {
    const updated = await db
      .update(pagesTable)
      .set({ publishAt })
      .where(eq(pagesTable.slug, slug))
      .returning({ id: pagesTable.id });
    if (updated.length === 0) return { error: `Seite "${slug}" nicht gefunden.` };
    return { error: null };
  } catch (err) {
    console.error(`[publish-schedule] setPagePublishAt(${slug}) failed:`, err);
    return { error: err instanceof Error ? err.message : "Unknown database error" };
  }
}
