"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/components/site/motion";

/**
 * Schmaler Lesefortschritts-Balken (fixiert oben). Misst den Scroll-Fortschritt
 * relativ zum referenzierten Artikel-Container (`targetId`), abzüglich Viewport,
 * nicht relativ zur gesamten Seite.
 *
 * Performance: scroll/resize werden über requestAnimationFrame gethrottlet
 * (passive listener), das Update läuft über `transform: scaleX` (GPU-freundlich),
 * nicht über `width`. Listener werden sauber aufgeräumt.
 *
 * prefers-reduced-motion: bei `reduce` folgt der Balken direkt (keine weiche
 * Transition); der Balken selbst bleibt sichtbar.
 *
 * SSR/Hydration: kein window-Zugriff vor mount, Berechnung erst im Effect.
 */
export function ReadingProgress({ targetId }: { targetId: string }) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    const target = document.getElementById(targetId);
    if (!target) return;

    let frame = 0;

    const compute = () => {
      frame = 0;
      const rect = target.getBoundingClientRect();
      const viewport = window.innerHeight;
      const scrollable = rect.height - viewport;
      let progress: number;
      if (scrollable <= 0) {
        progress = 1;
      } else {
        const scrolled = -rect.top;
        progress = scrolled / scrollable;
      }
      progress = Math.min(1, Math.max(0, progress));
      bar.style.transform = `scaleX(${progress})`;
    };

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(compute);
    };

    compute();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [targetId]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-accent"
        style={{
          transform: "scaleX(0)",
          transition: reduced ? "none" : "transform 120ms linear",
          willChange: "transform",
        }}
      />
    </div>
  );
}
