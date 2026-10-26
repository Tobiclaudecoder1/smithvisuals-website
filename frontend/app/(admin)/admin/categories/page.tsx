import Loading from "@/components/layout/loading";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pageCategories } from "@/lib/db/schema/pages";
import { revalidateNavRoutes } from "@/lib/page-builder/cache";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";
import CategoriesClient from "./categories-client";

export const metadata = { title: "Seitenkategorien | Admin" };

export type DbCategory = {
  id: number;
  key: string;
  label: string;
  plural_label: string | null;
  slug_prefix: string | null;
  description: string | null;
  is_active: boolean;
  sort_order: number;
};

export default function AdminCategoriesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Kategorien werden geladen …" animation="spinner" />
        </div>
      }
    >
      <AdminCategoriesContent />
    </Suspense>
  );
}

async function AdminCategoriesContent() {
  noStore();
  await requireAdminAccess();

  let categories: DbCategory[];
  try {
    categories = await db
      .select({
        id: pageCategories.id,
        key: pageCategories.key,
        label: pageCategories.label,
        plural_label: pageCategories.pluralLabel,
        slug_prefix: pageCategories.slugPrefix,
        description: pageCategories.description,
        is_active: pageCategories.isActive,
        sort_order: pageCategories.sortOrder,
      })
      .from(pageCategories)
      .orderBy(asc(pageCategories.sortOrder));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown database error";
    return (
      <main className="mx-auto w-full max-w-7xl px-6 py-8">
        <p className="rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
          Error loading categories: {message}
        </p>
      </main>
    );
  }

  async function saveCategory(formData: FormData): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();

    const id = formData.get("id");
    const key = (formData.get("key") as string | null)?.trim().toLowerCase() ?? "";
    const label = (formData.get("label") as string | null)?.trim() ?? "";
    const pluralLabel = (formData.get("plural_label") as string | null)?.trim() || null;
    const slugPrefix = (formData.get("slug_prefix") as string | null)?.trim().replace(/^\/+/, "") || null;
    const description = (formData.get("description") as string | null)?.trim() || null;
    const sortOrder = Number(formData.get("sort_order") ?? 0);

    if (!key || /\s/.test(key)) {
      return { error: "Key is required, must be lowercase and contain no spaces." };
    }
    if (!label) {
      return { error: "Label is required." };
    }

    // plural_label / slug_prefix are NOT NULL in the schema; the form allows
    // blank, so fall back to the label / key rather than sending null.
    const payload = {
      key,
      label,
      pluralLabel: pluralLabel ?? label,
      slugPrefix: slugPrefix ?? key,
      description,
      sortOrder,
    };

    try {
      if (id && id !== "") {
        await db.update(pageCategories).set(payload).where(eq(pageCategories.id, Number(id)));
      } else {
        await db.insert(pageCategories).values({ ...payload, isActive: true });
      }

      revalidateNavRoutes();
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Unknown error." };
    }
  }

  async function toggleCategoryActive(id: number, isActive: boolean): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      await db.update(pageCategories).set({ isActive }).where(eq(pageCategories.id, id));
      revalidateNavRoutes();
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Unknown error." };
    }
  }

  async function deleteCategory(id: number): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      await db.delete(pageCategories).where(eq(pageCategories.id, id));
      revalidateNavRoutes();
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Unknown error." };
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <section className="rounded-md border border-border bg-card p-6">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Admin</p>
          <h1 className="mt-1 text-2xl font-semibold">Seitenkategorien</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Seitenkategorien gruppieren Inhalte und bestimmen ihre Route. Jede Kategorie hat einen
            eindeutigen Key, eine lesbare Bezeichnung und optional ein Slug-Präfix.
          </p>
        </div>
      </section>

      <CategoriesClient
        categories={categories}
        saveCategory={saveCategory}
        toggleCategoryActive={toggleCategoryActive}
        deleteCategory={deleteCategory}
      />
    </main>
  );
}
