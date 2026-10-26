import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import { db } from "@/lib/db/client";
import { bugs as bugsTable, bugComments } from "@/lib/db/schema";
import { asc, desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getModuleConfig } from "@/lib/modules/module-store";
import BugTrackerClient from "@/components/admin/bugs/bug-tracker-client";
import type { BugRow, BugCommentRow } from "@/lib/bugs/types";

export const metadata = { title: "Bug Tracker | Admin" };

function toBugRow(r: typeof bugsTable.$inferSelect): BugRow {
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    screenshot_url: r.screenshotUrl,
    goal: r.goal,
    priority: r.priority as BugRow["priority"],
    status: r.status as BugRow["status"],
    page_url: r.pageUrl,
    browser: r.browser,
    reported_by: r.reportedBy,
    assigned_to: r.assignedTo,
    created_at: r.createdAt.toISOString(),
    updated_at: r.updatedAt.toISOString(),
  };
}

/** Keep partial updates partial — drop `undefined` values before .set(). */
function definedOnly<T extends Record<string, unknown>>(patch: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(patch).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}

export default async function AdminBugsPage() {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).bugs) notFound();

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Bugs werden geladen …" animation="spinner" />
        </div>
      }
    >
      <AdminBugsContent />
    </Suspense>
  );
}

async function AdminBugsContent() {
  noStore();

  // Read + all server actions below run behind the (admin) layout's
  // requireAdminAccess(); the legacy "Admins can manage bugs" RLS policy
  // (auth.jwt() app_metadata.user_role in (admin, super_admin)) is replaced by
  // that guard plus the explicit requireAdminAccess() in every action.
  const bugs = (
    await db.select().from(bugsTable).orderBy(desc(bugsTable.createdAt)).limit(500)
  ).map(toBugRow);

  // Server actions
  async function createBug(formData: FormData): Promise<{ error: string | null; id?: number }> {
    "use server";
    await requireAdminAccess();
    const title = formData.get("title") as string;
    const description = (formData.get("description") as string) || null;
    const screenshot_url = (formData.get("screenshot_url") as string) || null;
    const goal = (formData.get("goal") as string) || null;
    const priority = (formData.get("priority") as string) || "medium";
    const page_url = (formData.get("page_url") as string) || null;
    const browser = (formData.get("browser") as string) || null;

    if (!title?.trim()) return { error: "Titel ist erforderlich" };

    try {
      const [row] = await db
        .insert(bugsTable)
        .values({
          title: title.trim(),
          description,
          screenshotUrl: screenshot_url,
          goal,
          priority,
          pageUrl: page_url,
          browser,
        })
        .returning({ id: bugsTable.id });
      revalidatePath("/admin/bugs");
      return { error: null, id: row.id };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Insert failed" };
    }
  }

  async function updateBug(
    id: number,
    updates: Partial<Pick<BugRow, "title" | "description" | "screenshot_url" | "goal" | "priority" | "status" | "page_url" | "browser" | "assigned_to">>,
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      await db
        .update(bugsTable)
        .set({
          ...definedOnly({
            title: updates.title,
            description: updates.description,
            screenshotUrl: updates.screenshot_url,
            goal: updates.goal,
            priority: updates.priority,
            status: updates.status,
            pageUrl: updates.page_url,
            browser: updates.browser,
            assignedTo: updates.assigned_to,
          }),
          updatedAt: new Date(),
        })
        .where(eq(bugsTable.id, id));
      revalidatePath("/admin/bugs");
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Update failed" };
    }
  }

  async function deleteBug(id: number): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      await db.delete(bugsTable).where(eq(bugsTable.id, id));
      revalidatePath("/admin/bugs");
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Delete failed" };
    }
  }

  async function addComment(bugId: number, content: string): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    if (!content?.trim()) return { error: "Kommentar darf nicht leer sein" };
    try {
      await db.insert(bugComments).values({ bugId, content: content.trim() });
      // Also bump the bug's updated_at
      await db
        .update(bugsTable)
        .set({ updatedAt: new Date() })
        .where(eq(bugsTable.id, bugId));
      revalidatePath("/admin/bugs");
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Comment failed" };
    }
  }

  async function getComments(bugId: number): Promise<{ data: BugCommentRow[]; error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      const rows = await db
        .select()
        .from(bugComments)
        .where(eq(bugComments.bugId, bugId))
        .orderBy(asc(bugComments.createdAt));
      return {
        data: rows.map((r) => ({
          id: r.id,
          bug_id: r.bugId,
          user_id: r.userId,
          content: r.content,
          created_at: r.createdAt.toISOString(),
        })),
        error: null,
      };
    } catch (err) {
      return { data: [], error: err instanceof Error ? err.message : "Query failed" };
    }
  }

  return (
    <BugTrackerClient
      initialBugs={bugs}
      createBug={createBug}
      updateBug={updateBug}
      deleteBug={deleteBug}
      addComment={addComment}
      getComments={getComments}
    />
  );
}
