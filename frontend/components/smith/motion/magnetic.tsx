"use client";

import { usePrefersReducedMotion } from "@/components/site/motion";
import { motion, useMotionValue, useSpring } from "motion/react";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { FINE_POINTER, useMediaQuery } from "./use-media";

/**
 * Zieht den Inhalt leicht zum Mauszeiger, solange er darüber schwebt — der
 * Button „bemerkt" die Hand. Nur mit Maus/Trackpad, nicht bei Touch oder
 * reduzierter Bewegung. `strength` = Anteil des Zeiger-Versatzes (0–1).
 */
export function Magnetic({
  children,
  className,
  strength = 0.28,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const fine = useMediaQuery(FINE_POINTER);
  const active = fine && !reduced;
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 220, damping: 18, mass: 0.5 });
  const y = useSpring(my, { stiffness: 220, damping: 18, mass: 0.5 });

  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    mx.set((e.clientX - (r.left + r.width / 2)) * strength);
    my.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const reset = () => {
    mx.set(0);
    my.set(0);
  };

  return (
    <motion.span
      ref={ref}
      className={cn("inline-flex", className)}
      style={active ? { x, y } : { x: 0, y: 0 }}
      onPointerMove={active ? onMove : undefined}
      onPointerLeave={active ? reset : undefined}
    >
      {children}
    </motion.span>
  );
}
