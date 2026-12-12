"use client";

import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Kachel mit Lichtkegel, der dem Mauszeiger folgt — wie ein Handscheinwerfer
 * am Set. Die Position läuft über CSS-Variablen (`--sx`/`--sy`), gemalt wird
 * in `.sv-lamp::after` (globals.css, Block B2). Ohne Maus bleibt es dunkel.
 */
export function Spotlight({
  children,
  className,
  as: Tag = "div",
  id,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "li" | "article";
  id?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const frame = useRef(0);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    const el = ref.current;
    if (!el) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--sx", `${clientX - r.left}px`);
      el.style.setProperty("--sy", `${clientY - r.top}px`);
    });
  };

  return (
    <Tag ref={ref as never} id={id} className={cn("sv-lamp", className)} onPointerMove={onMove}>
      {children}
    </Tag>
  );
}
