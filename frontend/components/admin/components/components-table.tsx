"use client";

import { Input } from "@/components/ui/input";
import Link from "next/link";
import { useMemo, useState } from "react";

type ComponentRow = {
  id: number;
  key: string;
  name: string;
  renderMode: "registry" | "html" | "invalid" | "legacy_inferred";
  renderModeSource: "db" | "inferred";
  renderModeRaw: string | null;
  active: boolean;
};

type ComponentsTableProps = {
  rows: ComponentRow[];
};

type SortKey = "key" | "name" | "renderMode" | "active";
type SortDirection = "asc" | "desc";

function sortValue(row: ComponentRow, key: SortKey) {
  if (key === "active") {
    return row.active ? 1 : 0;
  }

  return row[key];
}

export default function ComponentsTable({ rows }: ComponentsTableProps) {
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("key");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

  const filtered = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const searched = normalizedQuery
      ? rows.filter((row) => {
          const haystack = `${row.key} ${row.name} ${row.renderMode} ${row.renderModeSource} ${row.renderModeRaw ?? ""}`.toLowerCase();
          return haystack.includes(normalizedQuery);
        })
      : rows;

    return [...searched].sort((left, right) => {
      const leftValue = sortValue(left, sortKey);
      const rightValue = sortValue(right, sortKey);

      if (typeof leftValue === "number" && typeof rightValue === "number") {
        const delta = leftValue - rightValue;
        return sortDirection === "asc" ? delta : -delta;
      }

      const compared = String(leftValue).localeCompare(String(rightValue));
      return sortDirection === "asc" ? compared : -compared;
    });
  }, [query, rows, sortDirection, sortKey]);

  const toggleSort = (nextKey: SortKey) => {
    if (sortKey === nextKey) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
      return;
    }

    setSortKey(nextKey);
    setSortDirection("asc");
  };

  const sortIndicator = (key: SortKey) => {
    if (sortKey !== key) return "";
    return sortDirection === "asc" ? " ↑" : " ↓";
  };

  return (
    <section className="mt-6 rounded-md border border-border bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {filtered.length} von {rows.length} Komponenten
        </p>
        <Input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Key, Name oder Render-Modus suchen"
          className="h-9 w-full max-w-sm"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="border-b border-border text-left text-muted-foreground">
              <th className="px-3 py-2 font-medium">
                <button type="button" onClick={() => toggleSort("key")}>
                  Key{sortIndicator("key")}
                </button>
              </th>
              <th className="px-3 py-2 font-medium">
                <button type="button" onClick={() => toggleSort("name")}>
                  Name{sortIndicator("name")}
                </button>
              </th>
              <th className="px-3 py-2 font-medium">
                <button type="button" onClick={() => toggleSort("renderMode")}>
                  Render-Modus{sortIndicator("renderMode")}
                </button>
              </th>
              <th className="px-3 py-2 font-medium">
                <button type="button" onClick={() => toggleSort("active")}>
                  Aktiv{sortIndicator("active")}
                </button>
              </th>
              <th className="px-3 py-2 font-medium">Aktion</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-6 text-center text-sm text-muted-foreground">
                  Keine Komponenten gefunden.
                </td>
              </tr>
            ) : (
              filtered.map((component) => (
                <tr key={component.id} className="border-b border-border/60">
                  <td className="px-3 py-2 font-mono text-xs">{component.key}</td>
                  <td className="px-3 py-2">{component.name}</td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-1 text-xs ${
                        component.renderMode === "invalid"
                          ? "bg-red-500/15 text-red-700 dark:text-red-300"
                          : component.renderModeSource === "inferred"
                            ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                            : "bg-secondary text-secondary-foreground"
                      }`}
                    >
                      {component.renderMode}
                    </span>
                    {component.renderMode === "invalid" ? (
                      <p className="mt-1 text-[11px] text-red-600">
                        raw: {component.renderModeRaw ?? "-"}
                      </p>
                    ) : component.renderModeSource === "inferred" ? (
                      <p className="mt-1 text-[11px] text-amber-600">inferred fallback</p>
                    ) : null}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={
                        component.active
                          ? "text-emerald-600 dark:text-emerald-400"
                          : "text-red-600 dark:text-red-400"
                      }
                    >
                      {component.active ? "ja" : "nein"}
                    </span>
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      href={`/admin/components/${component.key}`}
                      className="underline underline-offset-4"
                    >
                      Bearbeiten
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
