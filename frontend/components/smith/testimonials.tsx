"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "@/lib/utils";
import type { Testimonial } from "@/lib/site/home-content";
import { usePrefersReducedMotion } from "@/components/site/motion";

/**
 * Ein großes Zitat zur Zeit, mit Logo-Leiste als Auswahl. Wechselt alle neun
 * Sekunden, pausiert bei Hover/Fokus und bei reduzierter Bewegung. Der Wechsel
 * ist ein Fokuszug (unscharf → scharf); auf dem Handy lässt sich das Zitat
 * seitlich wischen.
 */
export function Testimonials({ items }: { items: Testimonial[] }) {
  const list = items.filter((t) => t && t.quote);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduced = usePrefersReducedMotion();
  const regionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reduced || paused || list.length < 2) return;
    const id = window.setTimeout(() => setActive((v) => (v + 1) % list.length), 9000);
    return () => window.clearTimeout(id);
  }, [active, paused, reduced, list.length]);

  if (list.length === 0) return null;
  const current = list[Math.min(active, list.length - 1)];

  return (
    <div
      ref={regionRef}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      className="grid gap-12 lg:grid-cols-[1fr_20rem] lg:gap-20"
    >
      <div className="relative" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.figure
            key={active}
            className="touch-pan-y"
            initial={reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(10px)", y: 10 }}
            animate={reduced ? { opacity: 1 } : { opacity: 1, filter: "blur(0px)", y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, filter: "blur(8px)", y: -6 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            drag={list.length > 1 ? "x" : false}
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.25}
            onDragEnd={(_, info) => {
              if (Math.abs(info.offset.x) < 60 && Math.abs(info.velocity.x) < 400) return;
              const dir = info.offset.x < 0 ? 1 : -1;
              setActive((v) => (v + dir + list.length) % list.length);
            }}
          >
        <span aria-hidden className="block font-league text-[9rem] leading-[0.6] text-sv-red-bright">“</span>
        <blockquote className="mt-2 text-[clamp(1.35rem,2.6vw,2.15rem)] font-light leading-[1.35] text-sv-paper">
          {current.quote}
        </blockquote>
        <figcaption className="mt-10 flex items-center gap-5">
          <span className="flex gap-1 text-sv-red-bright" aria-label="5 von 5 Sternen">
            {Array.from({ length: 5 }).map((_, i) => (
              <svg key={i} viewBox="0 0 20 20" className="h-3.5 w-3.5" fill="currentColor" aria-hidden>
                <path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6L10 15l-5.4 3 1.2-6L1.3 7.8l6.1-.7z" />
              </svg>
            ))}
          </span>
          <span>
            <span className="block text-sm font-semibold uppercase tracking-[0.16em] text-sv-paper">{current.author}</span>
            {current.company ? <span className="block text-sm text-sv-dim">{current.company}</span> : null}
          </span>
        </figcaption>
      </motion.figure>
        </AnimatePresence>
      </div>

      <ul className="grid grid-cols-3 content-start gap-px self-start border border-sv-line bg-sv-line lg:grid-cols-2" aria-label="Kundenstimme wählen">
        {list.map((t, i) => (
          <li key={`${t.author}-${i}`}>
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={i === active}
              aria-label={`Stimme von ${t.author}`}
              className={cn(
                "relative flex h-24 w-full items-center justify-center bg-sv-ink px-4 transition-colors duration-300",
                i === active ? "bg-[#101216]" : "hover:bg-[#0b0c0f]",
              )}
            >
              {t.logo ? (
                <span className="relative h-10 w-full">
                  <Image
                    src={t.logo}
                    alt=""
                    fill
                    sizes="160px"
                    className={cn(
                      "object-contain brightness-0 invert transition-opacity",
                      i === active ? "opacity-100" : "opacity-40",
                    )}
                  />
                </span>
              ) : (
                <span className={cn("font-league text-xl uppercase", i === active ? "text-sv-paper" : "text-sv-paper/40")}>
                  {t.author}
                </span>
              )}
              <span
                aria-hidden
                className={cn(
                  "absolute inset-x-0 bottom-0 h-0.5 origin-left bg-sv-red-bright",
                  i === active ? "scale-x-100" : "scale-x-0",
                )}
                style={
                  i === active && !reduced && !paused
                    ? { animation: "sv-progress 9s linear both" }
                    : undefined
                }
              />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
