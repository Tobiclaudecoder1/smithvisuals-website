"use client";

import { Fragment, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/site/motion";
import { cn } from "@/lib/utils";

/**
 * Überschrift, deren Wörter einzeln aus einer Maske nach oben fahren — wie
 * ein Titel, der im Abspann von unten ins Bild läuft. Der Text bleibt echter
 * Text (Screenreader lesen ihn normal). Ausgelöst einmal beim Sichtbarwerden;
 * bei reduzierter Bewegung sofort sichtbar.
 */
export function SplitReveal({
  text,
  as: Tag = "span",
  className,
  delay = 0,
  stagger = 45,
}: {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  className?: string;
  /** Start-Verzögerung in ms. */
  delay?: number;
  /** Abstand zwischen den Wörtern in ms (gedeckelt, damit lange Titel nicht schleppen). */
  stagger?: number;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const [seen, setSeen] = useState(false);
  const shown = reduced || seen;

  useEffect(() => {
    if (reduced) return;
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.2, rootMargin: "0px 0px -6% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  const words = text.split(/\s+/).filter(Boolean);
  const step = Math.min(stagger, 520 / Math.max(words.length, 1));

  return (
    <Tag ref={ref as never} className={cn("sv-split", className)} data-shown={shown ? "" : undefined}>
      {words.map((w, i) => (
        // Leerzeichen außerhalb der Maske: in inline-block würde es kollabieren.
        <Fragment key={`${w}-${i}`}>
          <span className="sv-split-mask">
            <span className="sv-split-word" style={{ transitionDelay: `${delay + i * step}ms` }}>
              {w}
            </span>
          </span>
          {i < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
