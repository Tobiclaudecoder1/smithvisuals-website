"use client";

import type { CSSProperties } from "react";
import { useEffect, useRef } from "react";

type Point = { x: number; y: number };

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function Hero1GlowTrail() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pointerTargetRef = useRef<Point>({ x: 0.5, y: 0.45 });
  const trailsRef = useRef<Point[]>([
    { x: 0.5, y: 0.45 },
    { x: 0.5, y: 0.45 },
    { x: 0.5, y: 0.45 },
  ]);
  const hasHoverRef = useRef(true);
  const rafRef = useRef<number | null>(null);
  const autoJumpRef = useRef<number | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const hoverMedia = window.matchMedia("(hover: hover) and (pointer: fine)");
    hasHoverRef.current = hoverMedia.matches;
    const stopAutoJump = () => {
      if (!autoJumpRef.current) return;
      window.clearInterval(autoJumpRef.current);
      autoJumpRef.current = null;
    };

    const startAutoJump = () => {
      if (autoJumpRef.current) return;
      autoJumpRef.current = window.setInterval(setNextAutoTarget, 1800);
    };

    const setNextAutoTarget = () => {
      if (hasHoverRef.current) return;

      pointerTargetRef.current = {
        x: 0.22 + Math.random() * 0.56,
        y: 0.18 + Math.random() * 0.56,
      };
    };

    const onPointerMove = (event: PointerEvent) => {
      if (!hasHoverRef.current) return;

      const bounds = root.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;

      const x = clamp((event.clientX - bounds.left) / bounds.width, 0, 1);
      const y = clamp((event.clientY - bounds.top) / bounds.height, 0, 1);

      pointerTargetRef.current = { x, y };
    };

    const onHoverModeChange = () => {
      hasHoverRef.current = hoverMedia.matches;
      if (!hasHoverRef.current) {
        setNextAutoTarget();
        startAutoJump();
      } else {
        stopAutoJump();
      }
    };

    const animate = () => {
      const target = pointerTargetRef.current;
      const trails = trailsRef.current;

      // Leading point follows target quickly, others create the trailing glow effect.
      trails[0].x += (target.x - trails[0].x) * 0.18;
      trails[0].y += (target.y - trails[0].y) * 0.18;
      trails[1].x += (trails[0].x - trails[1].x) * 0.12;
      trails[1].y += (trails[0].y - trails[1].y) * 0.12;
      trails[2].x += (trails[1].x - trails[2].x) * 0.08;
      trails[2].y += (trails[1].y - trails[2].y) * 0.08;

      for (const [index, trail] of trails.entries()) {
        root.style.setProperty(`--hero-glow-x-${index}`, `${trail.x * 100}%`);
        root.style.setProperty(`--hero-glow-y-${index}`, `${trail.y * 100}%`);
      }

      rafRef.current = window.requestAnimationFrame(animate);
    };

    hoverMedia.addEventListener("change", onHoverModeChange);
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    if (!hasHoverRef.current) {
      setNextAutoTarget();
      startAutoJump();
    }

    rafRef.current = window.requestAnimationFrame(animate);

    return () => {
      hoverMedia.removeEventListener("change", onHoverModeChange);
      window.removeEventListener("pointermove", onPointerMove);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
      }
      stopAutoJump();
    };
  }, []);

  return (
    <div
      ref={rootRef}
      className="pointer-events-none absolute inset-0 z-3"
      style={
        {
          ["--hero-glow-x-0" as string]: "50%",
          ["--hero-glow-y-0" as string]: "45%",
          ["--hero-glow-x-1" as string]: "50%",
          ["--hero-glow-y-1" as string]: "45%",
          ["--hero-glow-x-2" as string]: "50%",
          ["--hero-glow-y-2" as string]: "45%",
        } as CSSProperties
      }
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_var(--hero-glow-x-0)_var(--hero-glow-y-0),rgba(255,74,74,0.28),transparent_22%)] transition-opacity duration-300" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_var(--hero-glow-x-1)_var(--hero-glow-y-1),rgba(56,189,248,0.18),transparent_26%)] blur-[2px]" />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_var(--hero-glow-x-2)_var(--hero-glow-y-2),rgba(255,255,255,0.16),transparent_30%)] blur-sm" />
    </div>
  );
}
