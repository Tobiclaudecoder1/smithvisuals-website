"use client";

import { Input } from "@/components/ui/input";
import {
  BUILDER_COMPONENT_CATEGORY_OPTIONS,
  type BuilderComponentCategory,
  getBuilderComponentCategoryLabel,
  inferBuilderComponentCategory,
} from "@/lib/page-builder/component-categories";
import { useMemo, useState } from "react";

type DbComponent = {
  id: number;
  key: string | null;
  name: string | null;
  path: string | null;
};

type ComponentRegistryPanelProps = {
  registeredKeys: string[];
  dbCustomComponents: DbComponent[];
  hiddenDefaultDbComponentsCount: number;
};

type SourceFilter = "all" | "native" | "db";

type RegistryItem = {
  id: string;
  source: "native" | "db";
  key: string;
  name: string;
  path: string | null;
  category: Exclude<BuilderComponentCategory, "all">;
};

function normalizeKey(input: string | null | undefined) {
  return (input ?? "").trim().toLowerCase();
}

export default function ComponentRegistryPanel({
  registeredKeys,
  dbCustomComponents,
  hiddenDefaultDbComponentsCount,
}: ComponentRegistryPanelProps) {
  const [query, setQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState<BuilderComponentCategory>("all");

  const items = useMemo<RegistryItem[]>(() => {
    const native = registeredKeys.map((key) => ({
      id: `native:${key}`,
      source: "native" as const,
      key,
      name: key,
      path: null,
      category: inferBuilderComponentCategory(key, key),
    }));

    const db: RegistryItem[] = [];
    dbCustomComponents.forEach((component) => {
      const key = normalizeKey(component.key);
      if (!key) return;

      db.push({
        id: `db:${component.id}`,
        source: "db",
        key,
        name: component.name?.trim() || key,
        path: component.path,
        category: inferBuilderComponentCategory(key, component.name),
      });
    });

    return [...native, ...db].sort((left, right) => {
      if (left.source !== right.source) {
        return left.source === "native" ? -1 : 1;
      }
      return left.key.localeCompare(right.key);
    });
  }, [dbCustomComponents, registeredKeys]);

  const filteredItems = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return items.filter((item) => {
      if (sourceFilter !== "all" && item.source !== sourceFilter) {
        return false;
      }

      if (!normalizedQuery) {
        return categoryFilter === "all" || item.category === categoryFilter;
      }

      const haystack = `${item.key} ${item.name} ${item.path ?? ""}`.toLowerCase();
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }

      return categoryFilter === "all" || item.category === categoryFilter;
    });
  }, [categoryFilter, items, query, sourceFilter]);

  const nativeCount = items.filter((item) => item.source === "native").length;
  const dbCount = items.filter((item) => item.source === "db").length;

  return (
    <section className="rounded-md border border-border bg-card p-6 lg:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Component Registry</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Suche und filtere native Registry-Keys und DB-Komponenten.
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Native: {nativeCount} • DB: {dbCount} • ausgeblendete Default-DB: {" "}
            {hiddenDefaultDbComponentsCount}
          </p>
        </div>

        <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-[1fr_140px_170px]">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Key, Name oder Pfad suchen"
            className="h-9"
          />
          <select
            value={sourceFilter}
            onChange={(event) => setSourceFilter(event.target.value as SourceFilter)}
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          >
            <option value="all">Alle</option>
            <option value="native">Native</option>
            <option value="db">DB</option>
          </select>
          <select
            value={categoryFilter}
            onChange={(event) =>
              setCategoryFilter(event.target.value as BuilderComponentCategory)
            }
            className="h-9 rounded-md border border-input bg-background px-2 text-sm"
          >
            {BUILDER_COMPONENT_CATEGORY_OPTIONS.map((category) => (
              <option key={category.key} value={category.key}>
                {category.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 max-h-[420px] overflow-y-auto pr-1 scrollbar-thin [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-border/70">
        {filteredItems.length === 0 ? (
          <div className="rounded-md border border-border px-3 py-4 text-sm text-muted-foreground">
            Keine Treffer für den aktuellen Filter.
          </div>
        ) : (
          <ul className="space-y-2 text-sm">
            {filteredItems.map((item) => (
              <li key={item.id} className="rounded-md border border-border px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <code className="truncate">{item.key}</code>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] ${
                      item.source === "native"
                        ? "bg-secondary text-secondary-foreground"
                        : "bg-blue-500/15 text-blue-700 dark:text-blue-300"
                    }`}
                  >
                    {item.source === "native" ? "Native" : "DB"}
                  </span>
                </div>
                <p className="truncate text-xs text-muted-foreground">{item.name}</p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                  <span className="rounded-full border border-border px-2 py-0.5">
                    {getBuilderComponentCategoryLabel(item.category)}
                  </span>
                  {item.path ? (
                    <span className="truncate">
                      path: <code>{item.path}</code>
                    </span>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
