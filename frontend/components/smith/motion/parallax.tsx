"use client";

import { usePrefersReducedMotion } from "@/components/site/motion";
import { motion, useScroll, useSpring, useTransform } from "motion/react";
import { useRef, type ReactNode } from "react";

/**
 * Verschiebt den Inhalt beim Scrollen langsamer/schneller als die Seite.
 * `distance` = Gesamtweg in px über die Zeit, in der das Element den Viewport
 * durchquert (positiv: bewegt sich gegen die Scrollrichtung nach unten).
 * Nur transform, keine Layout-Arbeit. Reduzierte Bewegung: statisch.
 */
export function Parallax({
  children,
  className,
  distance = 120,
  scale,
}: {
  children?: ReactNode;
  className?: string;
  distance?: number;
  /** Optionaler Zoom über denselben Weg, z. B. [1.08, 1]. */
  scale?: [number, number];
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [-distance / 2, distance / 2]);
  const s = useTransform(scrollYProgress, [0, 1], scale ?? [1, 1]);

  return (
    <motion.div ref={ref} className={className} style={reduced ? { y: 0, scale: 1 } : { y, scale: s }}>
      {children}
    </motion.div>
  );
}

/**
 * Wächst beim Hereinscrollen von `from` auf 1 (und blendet dabei auf),
 * fertig, wenn die Oberkante die Viewport-Mitte erreicht. Für Bühnenmomente
 * wie den Film-Player.
 */
export function ScrollScale({
  children,
  className,
  from = 0.88,
  fade = false,
}: {
  children?: ReactNode;
  className?: string;
  from?: number;
  fade?: boolean;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start 0.45"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 160, damping: 30, mass: 0.4 });
  const scale = useTransform(smooth, [0, 1], [from, 1]);
  const opacity = useTransform(smooth, [0, 0.6], [fade ? 0.2 : 1, 1]);

  return (
    <motion.div ref={ref} className={className} style={reduced ? { scale: 1, opacity: 1 } : { scale, opacity }}>
      {children}
    </motion.div>
  );
}
