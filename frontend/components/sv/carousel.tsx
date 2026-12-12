"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Horizontales Karussell auf Basis von Scroll-Snap: Wischen, Trackpad und
 * Tastatur funktionieren nativ, die Pfeile scrollen um eine Seite weiter.
 * Ohne JS bleibt es eine scrollbare Leiste.
 */
export function Carousel({
  children,
  label,
  as: Track = "div",
  className = "",
  trackClassName = "",
}: {
  children: React.ReactNode;
  label: string;
  as?: "div" | "ul" | "ol";
  className?: string;
  trackClassName?: string;
}) {
  const trackRef = useRef<HTMLElement | null>(null);
  const [edge, setEdge] = useState({ start: true, end: false });

  const update = useCallback(() => {
    const el = trackRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth - 2;
    setEdge({ start: el.scrollLeft <= 2, end: el.scrollLeft >= max });
  }, []);

  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [update]);

  const page = (dir: 1 | -1) => {
    const el = trackRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: reduce ? "auto" : "smooth" });
  };

  const noOverflow = edge.start && edge.end;

  return (
    <div className={`sv-carousel ${className}`} data-static={noOverflow ? "" : undefined}>
      <Track
        ref={trackRef as React.Ref<never>}
        className={`sv-carousel__track ${trackClassName}`}
        role="region"
        aria-label={label}
        tabIndex={0}
      >
        {children}
      </Track>
      <div className="sv-carousel__controls" hidden={noOverflow}>
        <button type="button" className="sv-carousel__btn" onClick={() => page(-1)} disabled={edge.start} aria-label="Zurück">
          <span aria-hidden="true">&larr;</span>
        </button>
        <button type="button" className="sv-carousel__btn" onClick={() => page(1)} disabled={edge.end} aria-label="Weiter">
          <span aria-hidden="true">&rarr;</span>
        </button>
      </div>
    </div>
  );
}
