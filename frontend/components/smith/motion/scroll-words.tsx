"use client";

import { usePrefersReducedMotion } from "@/components/site/motion";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Absatz, der sich beim Lesen Wort für Wort „belichtet": von gedimmt zu voll,
 * gekoppelt an die Scrollposition. Text bleibt durchgehend lesbar (Minimum
 * 0.28 Deckkraft) und ist bei reduzierter Bewegung sofort voll da.
 */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.45"] });
  const words = text.split(/\s+/).filter(Boolean);

  if (reduced) return <p ref={ref} className={className}>{text}</p>;

  return (
    <p ref={ref} className={className}>
      {words.map((w, i) => (
        <Word key={`${w}-${i}`} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
          {w}
          {i < words.length - 1 ? " " : null}
        </Word>
      ))}
    </p>
  );
}

function Word({ children, progress, range }: { children: ReactNode; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.28, 1]);
  return <motion.span style={{ opacity }}>{children}</motion.span>;
}

/**
 * Hebt ein Listenelement hervor, sobald es die untere Bildhälfte erreicht —
 * die Liste liest sich wie Zeilen, die nacheinander ins Licht kommen.
 */
export function ScrollHighlight({
  children,
  className,
  as = "li",
}: {
  children: ReactNode;
  className?: string;
  as?: "li" | "div";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.92", "start 0.55"] });
  const opacity = useTransform(scrollYProgress, [0, 1], [0.3, 1]);
  const x = useTransform(scrollYProgress, [0, 1], [-18, 0]);
  const Tag = as === "li" ? motion.li : motion.div;

  return (
    <Tag ref={ref as never} className={cn(className)} style={reduced ? { opacity: 1, x: 0 } : { opacity, x }}>
      {children}
    </Tag>
  );
}
