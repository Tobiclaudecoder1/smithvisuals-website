"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/site/motion";
import { cn } from "@/lib/utils";

export type SectionNavItem = {
  id: string;
  label: string;
};

/**
 * Sticky Scroll-Spy-Inhaltsnavigation.
 *
 * Varianten:
 * - `"rail"` (Default): Desktop = dezente, sticky vertikale Nav (linke Spalte)
 *   mit Akzentstrich am aktiven Abschnitt; Mobile = horizontal scrollbare
 *   Chip-Leiste, sticky unter dem Header.
 * - `"bar"`: auf allen Breakpoints die sticky Chip-Leiste (für full-bleed
 *   Seiten ohne Seitenspalte, z. B. /about-me).
 *
 * Der jeweils sichtbare Abschnitt wird per IntersectionObserver ermittelt.
 * `prefers-reduced-motion` wird respektiert (kein Smooth-Scroll bei „reduce").
 */
export function SectionNav({
  items,
  className,
  ariaLabel = "Abschnittsnavigation",
  variant = "rail",
}: {
  items: SectionNavItem[];
  className?: string;
  variant?: "rail" | "bar";
  ariaLabel?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const [activeId, setActiveId] = useState<string>(items[0]?.id ?? "");
  const visible = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    if (items.length === 0) return;
    const targets = items
      .map((it) => document.getElementById(it.id))
      .filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;

    const order = new Map(items.map((it, i) => [it.id, i]));

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id;
          if (entry.isIntersecting) {
            visible.current.set(id, entry.intersectionRatio);
          } else {
            visible.current.delete(id);
          }
        }
        if (visible.current.size > 0) {
          let best: string | null = null;
          let bestPos = Number.POSITIVE_INFINITY;
          for (const id of visible.current.keys()) {
            const pos = order.get(id) ?? Number.POSITIVE_INFINITY;
            if (pos < bestPos) {
              bestPos = pos;
              best = id;
            }
          }
          if (best) setActiveId(best);
        }
      },
      {
        rootMargin: "-30% 0px -55% 0px",
        threshold: [0, 1],
      },
    );

    targets.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [items]);

  const handleClick = useCallback(
    (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
      const el = document.getElementById(id);
      if (!el) return; // nativer Anker-Sprung als Fallback
      e.preventDefault();
      setActiveId(id);
      el.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "start",
      });
      if (typeof history !== "undefined") {
        history.replaceState(null, "", `#${id}`);
      }
    },
    [reduced],
  );

  if (items.length === 0) return null;

  return (
    <nav aria-label={ariaLabel} className={className}>
      {/* ── Chip-Leiste (Mobile, bzw. alle Breakpoints bei variant="bar") ── */}
      <div
        className={cn(
          "sticky top-[64px] z-30 -mx-4 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 sm:-mx-6",
          variant === "bar" ? "block" : "md:hidden",
        )}
      >
        <ul className="flex gap-2 overflow-x-auto px-4 py-3 sm:px-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {items.map((it) => {
            const isActive = it.id === activeId;
            return (
              <li key={it.id} className="shrink-0">
                <a
                  href={`#${it.id}`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={(e) => handleClick(e, it.id)}
                  className={cn(
                    "inline-flex min-h-[40px] items-center whitespace-nowrap rounded-full border px-4 text-sm font-semibold transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                    isActive
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-border text-foreground/70 hover:border-accent/50 hover:text-primary",
                  )}
                >
                  {it.label}
                </a>
              </li>
            );
          })}
        </ul>
      </div>

      {/* ── Desktop: vertikale sticky Nav (nur variant="rail") ───────────── */}
      <div className={cn("sticky top-28", variant === "rail" ? "hidden md:block" : "hidden")}>
        <p className="mb-4 font-mono text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          Auf dieser Seite
        </p>
        <ul className="space-y-1 border-l border-border">
          {items.map((it) => {
            const isActive = it.id === activeId;
            return (
              <li key={it.id}>
                <a
                  href={`#${it.id}`}
                  aria-current={isActive ? "true" : undefined}
                  onClick={(e) => handleClick(e, it.id)}
                  className={cn(
                    "-ml-px flex min-h-[40px] items-center border-l-2 py-1.5 pl-4 text-sm font-medium leading-snug transition-colors",
                    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-inset",
                    isActive
                      ? "border-accent font-semibold text-accent"
                      : "border-transparent text-foreground/60 hover:border-border hover:text-primary",
                  )}
                >
                  {it.label}
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

export default SectionNav;
