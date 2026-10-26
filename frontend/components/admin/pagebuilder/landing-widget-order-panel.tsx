"use client";

import { useState, useRef, useTransition } from "react";
import { cn } from "@/lib/utils";
import { GripVertical, Monitor, Smartphone, Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type WidgetOrderRow = {
  key: string;
  label: string;
  enabled: boolean;
  enabledMobile: boolean;
  enabledDesktop: boolean;
};

type SaveAction = (
  order: string[],
  enabledMap: Record<string, { enabled: boolean; enabledMobile: boolean; enabledDesktop: boolean }>,
) => Promise<{ error: string | null }>;

type LandingWidgetOrderPanelProps = {
  widgets: WidgetOrderRow[];
  saveAction: SaveAction;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function LandingWidgetOrderPanel({
  widgets: initialWidgets,
  saveAction,
}: LandingWidgetOrderPanelProps) {
  const [rows, setRows] = useState<WidgetOrderRow[]>(initialWidgets);
  const [isPending, startTransition] = useTransition();
  const [savedOk, setSavedOk] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Drag state
  const dragIdx = useRef<number | null>(null);
  const [draggingKey, setDraggingKey] = useState<string | null>(null);
  const [overIdx, setOverIdx] = useState<number | null>(null);

  // ---------------------------------------------------------------------------
  // DnD handlers
  // ---------------------------------------------------------------------------
  function handleDragStart(e: React.DragEvent, idx: number) {
    dragIdx.current = idx;
    setDraggingKey(rows[idx].key);
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDragOver(e: React.DragEvent, idx: number) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    if (dragIdx.current === null || dragIdx.current === idx) return;
    setOverIdx(idx);
  }

  function handleDrop(e: React.DragEvent, idx: number) {
    e.preventDefault();
    if (dragIdx.current === null || dragIdx.current === idx) return;
    const newRows = [...rows];
    const [removed] = newRows.splice(dragIdx.current, 1);
    newRows.splice(idx, 0, removed);
    setRows(newRows);
    dragIdx.current = null;
    setDraggingKey(null);
    setOverIdx(null);
  }

  function handleDragEnd() {
    dragIdx.current = null;
    setDraggingKey(null);
    setOverIdx(null);
  }

  // ---------------------------------------------------------------------------
  // Toggle helpers
  // ---------------------------------------------------------------------------
  function toggle(key: string, field: "enabled" | "enabledMobile" | "enabledDesktop") {
    setRows((prev) =>
      prev.map((r) => (r.key === key ? { ...r, [field]: !r[field] } : r)),
    );
    setSavedOk(false);
    setErrorMsg(null);
  }

  // ---------------------------------------------------------------------------
  // Save
  // ---------------------------------------------------------------------------
  function handleSave() {
    setSavedOk(false);
    setErrorMsg(null);
    startTransition(async () => {
      const order = rows.map((r) => r.key);
      const enabledMap = Object.fromEntries(
        rows.map((r) => [
          r.key,
          { enabled: r.enabled, enabledMobile: r.enabledMobile, enabledDesktop: r.enabledDesktop },
        ]),
      );
      const result = await saveAction(order, enabledMap);
      if (result.error) {
        setErrorMsg(result.error);
      } else {
        setSavedOk(true);
        setTimeout(() => setSavedOk(false), 3000);
      }
    });
  }

  // ---------------------------------------------------------------------------
  // Render
  // ---------------------------------------------------------------------------
  return (
    <div className="flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-foreground">Widget-Reihenfolge &amp; Sichtbarkeit</p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Drag &amp; Drop zum Umordnen · Schalter für Sichtbarkeit
          </p>
        </div>
        <div className="flex items-center gap-2">
          {savedOk && (
            <span className="flex items-center gap-1 text-xs text-green-500">
              <CheckCircle2 className="h-3.5 w-3.5" /> Gespeichert
            </span>
          )}
          {errorMsg && <span className="text-xs text-destructive">{errorMsg}</span>}
          <Button size="sm" onClick={handleSave} disabled={isPending}>
            {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Speichern"}
          </Button>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 rounded-lg border border-border/50 bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
        <span className="flex items-center gap-1.5"><Eye className="h-3 w-3" /> Sichtbar gesamt</span>
        <span className="flex items-center gap-1.5"><Monitor className="h-3 w-3" /> Desktop</span>
        <span className="flex items-center gap-1.5"><Smartphone className="h-3 w-3" /> Mobil</span>
      </div>

      {/* Rows */}
      <div className="flex flex-col gap-1.5">
        {rows.map((row, idx) => {
          const isDragging = draggingKey === row.key;
          const isOver = overIdx === idx && !isDragging;
          return (
            <div
              key={row.key}
              draggable
              onDragStart={(e) => handleDragStart(e, idx)}
              onDragOver={(e) => handleDragOver(e, idx)}
              onDrop={(e) => handleDrop(e, idx)}
              onDragEnd={handleDragEnd}
              className={cn(
                "group flex items-center gap-3 rounded-md border px-3 py-2.5 transition-all duration-150",
                "select-none bg-card",
                isDragging && "opacity-40 scale-95",
                isOver && "border-primary/60 bg-primary/5",
                !isDragging && !isOver && "border-border/60 hover:border-border",
                !row.enabled && "opacity-50",
              )}
            >
              {/* Drag handle */}
              <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-muted-foreground/40 group-hover:text-muted-foreground active:cursor-grabbing" />

              {/* Position badge */}
              <span className="w-5 shrink-0 text-center text-[11px] font-mono text-muted-foreground/50">
                {idx + 1}
              </span>

              {/* Label */}
              <span className={cn("flex-1 text-sm font-medium", !row.enabled && "line-through text-muted-foreground")}>
                {row.label}
              </span>

              {/* Key badge */}
              <Badge variant="outline" className="hidden font-mono text-[10px] tracking-tight sm:flex">
                {row.key}
              </Badge>

              {/* Toggles */}
              <div className="flex items-center gap-1">
                {/* Overall enabled */}
                <button
                  type="button"
                  title={row.enabled ? "Ausblenden" : "Einblenden"}
                  onClick={() => toggle(row.key, "enabled")}
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-lg transition-colors",
                    row.enabled
                      ? "bg-primary/10 text-primary hover:bg-primary/20"
                      : "bg-muted text-muted-foreground hover:bg-muted/80",
                  )}
                >
                  {row.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                </button>

                {/* Desktop */}
                <button
                  type="button"
                  title={row.enabledDesktop ? "Desktop ausblenden" : "Desktop einblenden"}
                  onClick={() => toggle(row.key, "enabledDesktop")}
                  disabled={!row.enabled}
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-30",
                    row.enabledDesktop
                      ? "bg-blue-500/10 text-blue-500 hover:bg-blue-500/20"
                      : "bg-muted text-muted-foreground hover:bg-muted/80",
                  )}
                >
                  <Monitor className="h-3.5 w-3.5" />
                </button>

                {/* Mobile */}
                <button
                  type="button"
                  title={row.enabledMobile ? "Mobil ausblenden" : "Mobil einblenden"}
                  onClick={() => toggle(row.key, "enabledMobile")}
                  disabled={!row.enabled}
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-lg transition-colors disabled:pointer-events-none disabled:opacity-30",
                    row.enabledMobile
                      ? "bg-green-500/10 text-green-500 hover:bg-green-500/20"
                      : "bg-muted text-muted-foreground hover:bg-muted/80",
                  )}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
