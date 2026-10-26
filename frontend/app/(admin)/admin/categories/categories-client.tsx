"use client";

import { cn } from "@/lib/utils";
import { useState, useTransition } from "react";
import type { DbCategory } from "./page";

type CategoriesClientProps = {
  categories: DbCategory[];
  saveCategory: (formData: FormData) => Promise<{ error: string | null }>;
  toggleCategoryActive: (id: number, isActive: boolean) => Promise<{ error: string | null }>;
  deleteCategory: (id: number) => Promise<{ error: string | null }>;
};

type EditingCategory = Partial<DbCategory> & { _new?: boolean };

function CategoryForm({
  item,
  onSave,
  onCancel,
}: {
  item: EditingCategory;
  onSave: (formData: FormData) => Promise<{ error: string | null }>;
  onCancel: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fd = new FormData(event.currentTarget);

    startTransition(async () => {
      setError(null);
      const result = await onSave(fd);
      if (result.error) {
        setError(result.error);
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 rounded-md border border-border bg-card p-6">
      <h2 className="text-lg font-semibold">
        {item._new ? "New Category" : `Edit: ${item.label ?? item.key}`}
      </h2>

      <input type="hidden" name="id" value={item.id ?? ""} />

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">
            Key <span className="text-red-500">*</span>
          </label>
          <input
            name="key"
            defaultValue={item.key ?? ""}
            required
            placeholder="blog"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            Lowercase, no spaces. Used as a unique identifier.
          </p>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">
            Label <span className="text-red-500">*</span>
          </label>
          <input
            name="label"
            defaultValue={item.label ?? ""}
            required
            placeholder="Blog"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Bezeichnung (Mehrzahl)</label>
          <input
            name="plural_label"
            defaultValue={item.plural_label ?? ""}
            placeholder="Blog-Beiträge"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Slug-Präfix</label>
          <input
            name="slug_prefix"
            defaultValue={item.slug_prefix ?? ""}
            placeholder="blog"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
          <p className="mt-1 text-xs text-muted-foreground">
            No leading slash. e.g. <code>blog</code> → URLs become <code>/blog/...</code>
          </p>
        </div>

        <div className="sm:col-span-2">
          <label className="mb-1 block text-sm font-medium">Beschreibung</label>
          <textarea
            name="description"
            defaultValue={item.description ?? ""}
            rows={2}
            placeholder="Kurze Beschreibung dieser Kategorie …"
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium">Sort Order</label>
          <input
            name="sort_order"
            type="number"
            defaultValue={item.sort_order ?? 0}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:outline-hidden focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {error ? (
        <p className="mt-4 rounded-md border border-red-500/35 bg-red-500/10 px-3 py-2 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}

      <div className="mt-6 flex gap-3">
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
        >
          {pending ? "Saving..." : "Save"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-border px-4 py-2 text-sm hover:bg-accent"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default function CategoriesClient({
  categories,
  saveCategory,
  toggleCategoryActive,
  deleteCategory,
}: CategoriesClientProps) {
  const [editing, setEditing] = useState<EditingCategory | null>(null);
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  async function handleSave(formData: FormData): Promise<{ error: string | null }> {
    const result = await saveCategory(formData);
    if (result.error) {
      setFeedback({ type: "error", message: result.error });
    } else {
      setFeedback({ type: "success", message: "Category saved." });
      setEditing(null);
    }
    return result;
  }

  function handleToggle(cat: DbCategory) {
    startTransition(async () => {
      const result = await toggleCategoryActive(cat.id, !cat.is_active);
      if (result.error) {
        setFeedback({ type: "error", message: result.error });
      } else {
        setFeedback({
          type: "success",
          message: `Category "${cat.label}" ${cat.is_active ? "deactivated" : "activated"}.`,
        });
      }
    });
  }

  function handleDelete(cat: DbCategory) {
    if (!confirm(`Delete category "${cat.label}" (${cat.key})?`)) return;
    startTransition(async () => {
      const result = await deleteCategory(cat.id);
      if (result.error) {
        setFeedback({ type: "error", message: result.error });
      } else {
        setFeedback({ type: "success", message: `Category "${cat.label}" deleted.` });
      }
    });
  }

  return (
    <>
      {feedback ? (
        <div
          className={cn(
            "mt-4 rounded-md border px-3 py-2 text-sm",
            feedback.type === "success"
              ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
              : "border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300",
          )}
        >
          {feedback.message}
        </div>
      ) : null}

      <section className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={() =>
            setEditing({ _new: true, is_active: true, sort_order: 0 })
          }
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90"
        >
          + Kategorie hinzufügen
        </button>
      </section>

      {editing ? (
        <CategoryForm item={editing} onSave={handleSave} onCancel={() => setEditing(null)} />
      ) : null}

      <section className="mt-6 rounded-md border border-border bg-card p-5">
        <h2 className="text-base font-semibold">Alle Kategorien ({categories.length})</h2>

        {categories.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">Noch keine Kategorien. Oben eine anlegen.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="px-3 py-2 font-medium">Key</th>
                  <th className="px-3 py-2 font-medium">Bezeichnung</th>
                  <th className="px-3 py-2 font-medium">Bezeichnung (Mehrzahl)</th>
                  <th className="px-3 py-2 font-medium">Slug-Präfix</th>
                  <th className="px-3 py-2 font-medium">Reihenfolge</th>
                  <th className="px-3 py-2 font-medium">Aktiv</th>
                  <th className="px-3 py-2 font-medium">Aktionen</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((cat) => (
                  <tr key={cat.id} className="border-b border-border/60">
                    <td className="px-3 py-2 font-mono text-xs">{cat.key}</td>
                    <td className="px-3 py-2">{cat.label}</td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {cat.plural_label ?? <span className="italic text-xs">—</span>}
                    </td>
                    <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                      {cat.slug_prefix ? `/${cat.slug_prefix}` : <span className="italic">—</span>}
                    </td>
                    <td className="px-3 py-2 text-xs">{cat.sort_order}</td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => handleToggle(cat)}
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-medium transition",
                          cat.is_active
                            ? "bg-emerald-500/15 text-emerald-700 hover:bg-emerald-500/25 dark:text-emerald-300"
                            : "bg-secondary text-secondary-foreground hover:bg-secondary/80",
                        )}
                      >
                        {cat.is_active ? "aktiv" : "inaktiv"}
                      </button>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setEditing({ ...cat })}
                          className="underline underline-offset-4"
                        >
                          Bearbeiten
                        </button>
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => handleDelete(cat)}
                          className="text-red-600 underline underline-offset-4 dark:text-red-400"
                        >
                          Löschen
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
