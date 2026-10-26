"use client";

import { useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BUILDER_COMPONENT_CATEGORY_OPTIONS,
  getBuilderComponentCategoryLabel,
  inferBuilderComponentCategory,
  type BuilderComponentCategory,
} from "@/lib/page-builder/component-categories";
import type { EditorAvailableComponent } from "@/lib/page-builder/types";
import { cn } from "@/lib/utils";
import { Search } from "lucide-react";

type ComponentPickerDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  availableComponents: EditorAvailableComponent[];
  onPick: (componentKey: string) => void;
  title?: string;
};

/** Suchbare Komponenten-Auswahl. Ersetzt das alte 100-Optionen-`<select>`. */
export default function ComponentPickerDialog({
  open,
  onOpenChange,
  availableComponents,
  onPick,
  title = "Komponente hinzufügen",
}: ComponentPickerDialogProps) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<BuilderComponentCategory>("all");

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return availableComponents.filter((component) => {
      if (
        category !== "all" &&
        inferBuilderComponentCategory(component.key, component.name) !== category
      ) {
        return false;
      }
      if (!needle) return true;
      return `${component.key} ${component.name ?? ""} ${component.path ?? ""}`
        .toLowerCase()
        .includes(needle);
    });
  }, [availableComponents, category, query]);

  // Der Dialog bleibt gemountet, sein State überlebt also das Schließen. Beim
  // Zumachen beide Filter zurücksetzen — sonst sucht der nächste Aufruf still in
  // der zuletzt gewählten Kategorie weiter und meldet „Nichts gefunden".
  // Läuft über jeden Schließweg: Auswahl, Escape, Klick auf den Overlay.
  function close() {
    setQuery("");
    setCategory("all");
    onOpenChange(false);
  }

  function pick(componentKey: string) {
    onPick(componentKey);
    close();
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? onOpenChange(true) : close())}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {results.length} von {availableComponents.length} Komponenten
          </DialogDescription>
        </DialogHeader>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            className="h-10 w-full rounded-lg border border-input bg-background pl-9 pr-3 text-sm"
            placeholder="Suchen…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && results.length > 0) pick(results[0].key);
            }}
          />
        </div>

        <div className="flex flex-wrap gap-1">
          {BUILDER_COMPONENT_CATEGORY_OPTIONS.map((option) => (
            <button
              key={option.key}
              type="button"
              onClick={() => setCategory(option.key)}
              className={cn(
                "rounded-full border px-2.5 py-1 text-xs transition-colors",
                category === option.key
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border/60 text-muted-foreground hover:border-border hover:text-foreground",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="grid max-h-[45vh] grid-cols-1 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
          {results.length === 0 ? (
            <p className="col-span-full py-8 text-center text-sm text-muted-foreground">
              Nichts gefunden.
            </p>
          ) : (
            results.map((component) => (
              <button
                key={component.id}
                type="button"
                onClick={() => pick(component.key)}
                className="flex flex-col items-start gap-0.5 rounded-lg border border-border/60 px-3 py-2 text-left transition-colors hover:border-primary/60 hover:bg-accent/40"
              >
                <span className="text-sm font-medium">{component.name ?? component.key}</span>
                <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span className="rounded bg-muted px-1.5 py-0.5">
                    {getBuilderComponentCategoryLabel(
                      inferBuilderComponentCategory(component.key, component.name),
                    )}
                  </span>
                  <span className="truncate font-mono">{component.key}</span>
                </span>
              </button>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
