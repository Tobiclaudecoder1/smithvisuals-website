"use client";

import { useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { ChevronRight, Copy, GripVertical, Layers, Plus, Settings2, Trash2 } from "lucide-react";
import type { EditorAvailableComponent } from "@/lib/page-builder/types";
import { sameSelection, type LocalSection, type Selection } from "./editor-utils";
import { getComponentDisplayName } from "./use-builder-page";

type DragItem =
  | { kind: "section"; index: number }
  | { kind: "component"; sectionId: string; componentId: string; index: number };

type DropAt =
  | { kind: "section"; index: number }
  | { kind: "component"; sectionId: string; index: number };

type OutlinePanelProps = {
  sections: LocalSection[];
  availableComponents: EditorAvailableComponent[];
  selection: Selection | null;
  onSelect: (selection: Selection) => void;
  onAddSection: () => void;
  onAddComponent: (sectionLocalId: string) => void;
  onDuplicateSection: (sectionLocalId: string) => void;
  onRemoveSection: (sectionLocalId: string) => void;
  onDuplicateComponent: (sectionLocalId: string, componentLocalId: string) => void;
  onRemoveComponent: (sectionLocalId: string, componentLocalId: string) => void;
  onMoveSection: (fromIndex: number, toIndex: number) => void;
  onMoveComponent: (
    fromSectionId: string,
    componentLocalId: string,
    toSectionId: string,
    toIndex: number,
  ) => void;
};

function dropKey(at: DropAt | null) {
  if (!at) return "";
  return at.kind === "section" ? `s:${at.index}` : `c:${at.sectionId}:${at.index}`;
}

/** Ober- oder untere Hälfte der Zeile? Bestimmt „davor" vs. „danach". */
function isAfter(event: DragEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  return event.clientY > rect.top + rect.height / 2;
}

export default function OutlinePanel({
  sections,
  availableComponents,
  selection,
  onSelect,
  onAddSection,
  onAddComponent,
  onDuplicateSection,
  onRemoveSection,
  onDuplicateComponent,
  onRemoveComponent,
  onMoveSection,
  onMoveComponent,
}: OutlinePanelProps) {
  const drag = useRef<DragItem | null>(null);
  const [dropAt, setDropAt] = useState<DropAt | null>(null);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});

  function reset() {
    drag.current = null;
    setDropAt(null);
  }

  function commitDrop(target: DropAt) {
    const item = drag.current;
    reset();
    if (!item) return;

    if (item.kind === "section" && target.kind === "section") {
      const to = item.index < target.index ? target.index - 1 : target.index;
      onMoveSection(item.index, to);
      return;
    }

    if (item.kind === "component" && target.kind === "component") {
      const to =
        item.sectionId === target.sectionId && item.index < target.index
          ? target.index - 1
          : target.index;
      onMoveComponent(item.sectionId, item.componentId, target.sectionId, to);
    }
  }

  /**
   * Enter/Leertaste wählt aus, Alt+↑/↓ verschiebt — Klick und Drag&Drop allein
   * sind nicht tastaturbedienbar (ein `div` löst bei Enter kein `click` aus).
   * Nur Tastendrücke auf der Zeile selbst: sonst würde das preventDefault die
   * Aktivierung der Buttons *in* der Zeile abwürgen.
   */
  function onRowKeyDown(event: KeyboardEvent<HTMLElement>, item: DragItem, select: () => void) {
    if (event.target !== event.currentTarget) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      select();
      return;
    }
    if (!event.altKey || (event.key !== "ArrowUp" && event.key !== "ArrowDown")) return;
    event.preventDefault();
    const delta = event.key === "ArrowUp" ? -1 : 1;

    if (item.kind === "section") {
      onMoveSection(item.index, Math.max(0, Math.min(item.index + delta, sections.length - 1)));
      return;
    }
    const section = sections.find((s) => s.localId === item.sectionId);
    if (!section) return;
    onMoveComponent(
      item.sectionId,
      item.componentId,
      item.sectionId,
      Math.max(0, Math.min(item.index + delta, section.components.length - 1)),
    );
  }

  return (
    <div className="space-y-1" onDragEnd={reset} onDrop={reset}>
      <button
        type="button"
        onClick={() => onSelect({ kind: "page" })}
        className={cn(
          "flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors",
          selection?.kind === "page"
            ? "bg-primary/10 text-primary"
            : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
        )}
      >
        <Settings2 className="h-3.5 w-3.5 shrink-0" />
        <span className="flex-1 truncate">Seiten-Einstellungen</span>
      </button>

      <div className="flex items-center gap-2 px-2 pb-1 pt-2">
        <Layers className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="flex-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Struktur
        </span>
        <button
          type="button"
          onClick={onAddSection}
          title="Section hinzufügen"
          className="flex h-6 w-6 items-center justify-center rounded-md border border-border/60 text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </div>

      {sections.length === 0 ? (
        <button
          type="button"
          onClick={onAddSection}
          className="w-full rounded-lg border border-dashed border-border px-3 py-6 text-xs text-muted-foreground transition-colors hover:border-primary/60 hover:text-primary"
        >
          Noch keine Section — jetzt anlegen
        </button>
      ) : null}

      <div role="tree" aria-label="Seitenstruktur" className="space-y-1">
        {sections.map((section, sectionIndex) => {
          const isCollapsed = collapsed[section.localId] ?? false;
          const sectionSelected = sameSelection(selection, {
            kind: "section",
            sectionId: section.localId,
          });
          const sectionItem: DragItem = { kind: "section", index: sectionIndex };
          const selectSection = () => onSelect({ kind: "section", sectionId: section.localId });
          // Bei zugeklappter Section fehlt die Ziel-Linie im Kind-Block — ohne
          // diese Markierung wäre ein Komponenten-Drop auf den Kopf unsichtbar.
          const dropOnCollapsedHead =
            isCollapsed && dropKey(dropAt) === `c:${section.localId}:${section.components.length}`;

          return (
            <div key={section.localId}>
              <div
                className={cn(
                  "h-0.5 rounded-full transition-colors",
                  dropKey(dropAt) === `s:${sectionIndex}` ? "bg-primary" : "bg-transparent",
                )}
              />
              <div
                role="treeitem"
                tabIndex={0}
                aria-selected={sectionSelected}
                aria-expanded={!isCollapsed}
                draggable
                onDragStart={(event) => {
                  drag.current = sectionItem;
                  event.dataTransfer.effectAllowed = "move";
                }}
                onDragOver={(event) => {
                  const item = drag.current;
                  if (!item) return;
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  if (item.kind === "section") {
                    setDropAt({ kind: "section", index: sectionIndex + (isAfter(event) ? 1 : 0) });
                  } else {
                    // Komponente auf einen Section-Kopf: ans Ende dieser Section.
                    setDropAt({
                      kind: "component",
                      sectionId: section.localId,
                      index: section.components.length,
                    });
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  if (dropAt) commitDrop(dropAt);
                  else reset();
                }}
                onKeyDown={(event) => onRowKeyDown(event, sectionItem, selectSection)}
                onClick={selectSection}
                className={cn(
                  "group flex cursor-pointer items-center gap-1 rounded-lg px-1.5 py-1.5 text-sm transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                  sectionSelected ? "bg-primary/10 text-primary" : "hover:bg-accent/50",
                  dropOnCollapsedHead && "ring-2 ring-primary",
                )}
              >
                <GripVertical className="h-3.5 w-3.5 shrink-0 cursor-grab text-muted-foreground/40 group-hover:text-muted-foreground active:cursor-grabbing" />
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    setCollapsed((prev) => ({ ...prev, [section.localId]: !isCollapsed }));
                  }}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-background"
                  title={isCollapsed ? "Aufklappen" : "Zuklappen"}
                >
                  <ChevronRight
                    className={cn("h-3.5 w-3.5 transition-transform", !isCollapsed && "rotate-90")}
                  />
                </button>
                <span className="flex-1 truncate font-medium">
                  {section.name?.trim() || `Section ${sectionIndex + 1}`}
                </span>
                <span className="shrink-0 text-[10px] tabular-nums text-muted-foreground/60">
                  {section.components.length}
                </span>
                <RowActions
                  onAdd={() => onAddComponent(section.localId)}
                  onDuplicate={() => onDuplicateSection(section.localId)}
                  onRemove={() => onRemoveSection(section.localId)}
                />
              </div>

              {isCollapsed ? null : (
                <div role="group" className="ml-4 border-l border-border/50 pl-1.5">
                  {section.components.length === 0 ? (
                    <div
                      onDragOver={(event) => {
                        if (drag.current?.kind !== "component") return;
                        event.preventDefault();
                        setDropAt({ kind: "component", sectionId: section.localId, index: 0 });
                      }}
                      onDrop={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        commitDrop({ kind: "component", sectionId: section.localId, index: 0 });
                      }}
                      className={cn(
                        "my-0.5 rounded-md border border-dashed px-2 py-1.5 text-[11px] transition-colors",
                        dropKey(dropAt) === `c:${section.localId}:0`
                          ? "border-primary text-primary"
                          : "border-border/60 text-muted-foreground/70",
                      )}
                    >
                      leer — Komponente hierher ziehen
                    </div>
                  ) : null}

                  {section.components.map((component, componentIndex) => {
                    const componentSelected = sameSelection(selection, {
                      kind: "component",
                      sectionId: section.localId,
                      componentId: component.localId,
                    });
                    const componentItem: DragItem = {
                      kind: "component",
                      sectionId: section.localId,
                      componentId: component.localId,
                      index: componentIndex,
                    };
                    const selectComponent = () =>
                      onSelect({
                        kind: "component",
                        sectionId: section.localId,
                        componentId: component.localId,
                      });

                    return (
                      <div key={component.localId}>
                        <div
                          className={cn(
                            "h-0.5 rounded-full transition-colors",
                            dropKey(dropAt) === `c:${section.localId}:${componentIndex}`
                              ? "bg-primary"
                              : "bg-transparent",
                          )}
                        />
                        <div
                          role="treeitem"
                          tabIndex={0}
                          aria-selected={componentSelected}
                          draggable
                          onDragStart={(event) => {
                            event.stopPropagation();
                            drag.current = componentItem;
                            event.dataTransfer.effectAllowed = "move";
                          }}
                          onDragOver={(event) => {
                            if (drag.current?.kind !== "component") return;
                            event.preventDefault();
                            event.stopPropagation();
                            event.dataTransfer.dropEffect = "move";
                            setDropAt({
                              kind: "component",
                              sectionId: section.localId,
                              index: componentIndex + (isAfter(event) ? 1 : 0),
                            });
                          }}
                          onDrop={(event) => {
                            event.preventDefault();
                            event.stopPropagation();
                            if (dropAt) commitDrop(dropAt);
                            else reset();
                          }}
                          onKeyDown={(event) => onRowKeyDown(event, componentItem, selectComponent)}
                          onClick={(event) => {
                            event.stopPropagation();
                            selectComponent();
                          }}
                          className={cn(
                            "group flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-xs transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
                            componentSelected
                              ? "bg-primary/10 text-primary"
                              : "text-muted-foreground hover:bg-accent/50 hover:text-foreground",
                          )}
                        >
                          <GripVertical className="h-3 w-3 shrink-0 cursor-grab text-muted-foreground/30 group-hover:text-muted-foreground active:cursor-grabbing" />
                          <span className="flex-1 truncate">
                            {getComponentDisplayName(component, availableComponents)}
                          </span>
                          <RowActions
                            onDuplicate={() =>
                              onDuplicateComponent(section.localId, component.localId)
                            }
                            onRemove={() => onRemoveComponent(section.localId, component.localId)}
                          />
                        </div>
                      </div>
                    );
                  })}

                  <div
                    className={cn(
                      "h-0.5 rounded-full transition-colors",
                      dropKey(dropAt) === `c:${section.localId}:${section.components.length}`
                        ? "bg-primary"
                        : "bg-transparent",
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => onAddComponent(section.localId)}
                    className="mt-0.5 flex w-full items-center gap-1 rounded-md px-1.5 py-1 text-[11px] text-muted-foreground/70 transition-colors hover:bg-accent/50 hover:text-foreground"
                  >
                    <Plus className="h-3 w-3" /> Komponente
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div
        className={cn(
          "h-0.5 rounded-full transition-colors",
          dropKey(dropAt) === `s:${sections.length}` ? "bg-primary" : "bg-transparent",
        )}
        onDragOver={(event) => {
          if (drag.current?.kind !== "section") return;
          event.preventDefault();
          setDropAt({ kind: "section", index: sections.length });
        }}
        onDrop={(event) => {
          event.preventDefault();
          commitDrop({ kind: "section", index: sections.length });
        }}
      />
    </div>
  );
}

function RowActions({
  onAdd,
  onDuplicate,
  onRemove,
}: {
  onAdd?: () => void;
  onDuplicate: () => void;
  onRemove: () => void;
}) {
  return (
    <span className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
      {onAdd ? (
        <IconAction title="Komponente hinzufügen" onClick={onAdd}>
          <Plus className="h-3 w-3" />
        </IconAction>
      ) : null}
      <IconAction title="Duplizieren" onClick={onDuplicate}>
        <Copy className="h-3 w-3" />
      </IconAction>
      <IconAction title="Löschen" onClick={onRemove} destructive>
        <Trash2 className="h-3 w-3" />
      </IconAction>
    </span>
  );
}

function IconAction({
  title,
  onClick,
  destructive,
  children,
}: {
  title: string;
  onClick: () => void;
  destructive?: boolean;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={(event) => {
        event.stopPropagation();
        onClick();
      }}
      className={cn(
        "flex h-5 w-5 items-center justify-center rounded text-muted-foreground transition-colors hover:bg-background",
        destructive ? "hover:text-destructive" : "hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}
