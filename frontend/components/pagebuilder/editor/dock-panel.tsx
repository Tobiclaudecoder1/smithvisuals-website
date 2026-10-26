"use client";

import {
  useCallback,
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight, GripVertical, PanelLeft, Pin, X } from "lucide-react";
import { clampFloatToViewport } from "./editor-utils";

export type DockState = {
  /** "docked" = Spalte im Grid, "float" = frei positionierbares Fenster. */
  mode: "docked" | "float";
  x: number;
  y: number;
  w: number;
  h: number;
  collapsed: boolean;
};

export const DEFAULT_DOCK: DockState = {
  mode: "docked",
  x: 120,
  y: 120,
  w: 320,
  h: 560,
  collapsed: false,
};

const MIN_W = 240;
const MAX_W = 720;
const MIN_H = 200;

type DockPanelProps = {
  title: string;
  side: "left" | "right";
  state: DockState;
  onChange: (next: DockState) => void;
  children: ReactNode;
  /** Extra-Buttons in der Kopfzeile (z. B. „+ Section"). */
  actions?: ReactNode;
};

/**
 * Panel-Shell: entweder Spalte am Rand oder schwebendes Fenster (Kopfzeile
 * ziehen, Ecke resizen). Der Zustand wird vom Aufrufer gehalten und persistiert.
 */
export default function DockPanel({
  title,
  side,
  state,
  onChange,
  children,
  actions,
}: DockPanelProps) {
  const drag = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(
    null,
  );
  const resize = useRef<{ startX: number; startY: number; origW: number; origH: number } | null>(
    null,
  );

  const clampToViewport = useCallback(
    (x: number, y: number, w: number) =>
      clampFloatToViewport(x, y, w, window.innerWidth, window.innerHeight),
    [],
  );

  // Die persistierte Position gilt für den Viewport von damals. Ohne diesen
  // Abgleich läge ein am breiten Monitor nach rechts gezogenes Panel am
  // kleineren Bildschirm dauerhaft außerhalb (position: fixed, also auch nicht
  // wegscrollbar) und wäre nicht mehr erreichbar.
  useEffect(() => {
    if (state.mode !== "float") return;
    const fit = () => {
      const next = clampToViewport(state.x, state.y, state.w);
      if (next.x !== state.x || next.y !== state.y) onChange({ ...state, ...next });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [clampToViewport, onChange, state]);

  function onHeaderPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (state.mode !== "float") return;
    // Auf einem Kopf-Button darf kein Drag starten: setPointerCapture leitet den
    // folgenden pointerup *und* den daraus abgeleiteten click auf den Header um,
    // der Button-onClick feuert dann nie (Pin/Ausblenden wären tot).
    if (event.target instanceof Element && event.target.closest("button")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { startX: event.clientX, startY: event.clientY, origX: state.x, origY: state.y };
  }

  function onHeaderPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    const next = clampToViewport(
      drag.current.origX + (event.clientX - drag.current.startX),
      drag.current.origY + (event.clientY - drag.current.startY),
      state.w,
    );
    onChange({ ...state, ...next });
  }

  function endHeaderDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    event.currentTarget.releasePointerCapture(event.pointerId);
    drag.current = null;
  }

  function onResizePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    resize.current = {
      startX: event.clientX,
      startY: event.clientY,
      origW: state.w,
      origH: state.h,
    };
  }

  function onResizePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!resize.current) return;
    const deltaX = event.clientX - resize.current.startX;
    // Docked rechts: nach links ziehen macht breiter.
    const signedX = state.mode === "docked" && side === "right" ? -deltaX : deltaX;
    onChange({
      ...state,
      w: Math.max(MIN_W, Math.min(MAX_W, resize.current.origW + signedX)),
      h:
        state.mode === "float"
          ? Math.max(MIN_H, resize.current.origH + (event.clientY - resize.current.startY))
          : state.h,
    });
  }

  function endResize(event: ReactPointerEvent<HTMLDivElement>) {
    if (!resize.current) return;
    event.currentTarget.releasePointerCapture(event.pointerId);
    resize.current = null;
  }

  const floating = state.mode === "float";

  if (state.collapsed) {
    return (
      <button
        type="button"
        onClick={() => onChange({ ...state, collapsed: false })}
        className="sticky top-20 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-sm transition-colors hover:text-foreground"
        title={`${title} einblenden`}
      >
        {side === "left" ? <PanelLeft className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
      </button>
    );
  }

  const header = (
    <div
      onPointerDown={onHeaderPointerDown}
      onPointerMove={onHeaderPointerMove}
      onPointerUp={endHeaderDrag}
      onPointerCancel={endHeaderDrag}
      className={cn(
        "flex items-center gap-1 rounded-t-xl border-b border-border/60 bg-muted/40 px-2 py-1.5",
        floating && "cursor-grab active:cursor-grabbing",
      )}
    >
      {floating ? <GripVertical className="h-3.5 w-3.5 text-muted-foreground/60" /> : null}
      <span className="flex-1 truncate text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {title}
      </span>
      {actions}
      <button
        type="button"
        title={floating ? "Andocken" : "Loslösen"}
        onClick={() => onChange({ ...state, mode: floating ? "docked" : "float" })}
        className={cn(
          "flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground",
          floating && "text-primary",
        )}
      >
        <Pin className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Ausblenden"
        onClick={() => onChange({ ...state, collapsed: true })}
        className="flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
      >
        {floating ? (
          <X className="h-3.5 w-3.5" />
        ) : side === "left" ? (
          <ChevronLeft className="h-3.5 w-3.5" />
        ) : (
          <ChevronRight className="h-3.5 w-3.5" />
        )}
      </button>
    </div>
  );

  const body = <div className="min-h-0 flex-1 overflow-y-auto p-2.5">{children}</div>;

  if (floating) {
    return (
      <div
        className="fixed z-50 flex flex-col rounded-xl border border-border bg-card shadow-2xl"
        style={{ left: state.x, top: state.y, width: state.w, height: state.h }}
      >
        {header}
        {body}
        <div
          onPointerDown={onResizePointerDown}
          onPointerMove={onResizePointerMove}
          onPointerUp={endResize}
          onPointerCancel={endResize}
          className="absolute bottom-0 right-0 h-4 w-4 cursor-nwse-resize rounded-br-xl bg-linear-to-br from-transparent to-border"
          title="Größe ändern"
        />
      </div>
    );
  }

  return (
    <aside
      className="relative flex max-h-[calc(100svh-6.5rem)] shrink-0 flex-col self-start overflow-hidden rounded-xl border border-border bg-card"
      style={{ width: state.w }}
    >
      {header}
      {body}
      <div
        onPointerDown={onResizePointerDown}
        onPointerMove={onResizePointerMove}
        onPointerUp={endResize}
        onPointerCancel={endResize}
        className={cn(
          "absolute inset-y-0 w-1.5 cursor-col-resize transition-colors hover:bg-primary/40",
          side === "left" ? "right-0" : "left-0",
        )}
        title="Breite ändern"
      />
    </aside>
  );
}
