"use client";

import Image from "next/image";
import { usePrefersReducedMotion } from "@/components/site/motion";
import { motion, useMotionValue, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import type { Discipline } from "@/lib/site/leistungen-content";
import { cn } from "@/lib/utils";
import { LoopVideo } from "./loop-video";
import { Spotlight } from "./spotlight";
import { LG_UP, useMediaQuery } from "./use-media";

// Positionen im Desktop-Bento (12 Spalten, 2 Reihen). Die erste Disziplin ist
// meist Hochformat (Reels), sie bekommt die volle Höhe links.
const SPANS = [
  "lg:col-span-5 lg:row-span-2",
  "lg:col-span-7",
  "lg:col-span-7",
  "lg:col-span-6",
  "lg:col-span-6",
];

/**
 * Disziplinen als interaktives Bento.
 * - Desktop: asymmetrisches Raster, Live-Loops, Lichtkegel unter der Maus;
 *   die übrigen Kacheln treten zurück, sobald eine im Fokus ist.
 * - Mobil: Karten-Stapel — jede Karte bleibt oben kleben, die nächste schiebt
 *   sich darüber, die untere sinkt leicht zurück.
 * Sprungmarken (`#videografie`) liegen auf eigenen, nie klebenden Ankern,
 * damit Scroll-Ziele auch im Stapel stimmen.
 */
export function DisciplineBento({ items }: { items: Discipline[] }) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const lg = useMediaQuery(LG_UP, true);
  const reduced = usePrefersReducedMotion();
  const stack = !lg && !reduced && items.length > 1;
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start start", "end end"] });

  return (
    <div
      ref={listRef}
      className="group/bento relative flex flex-col lg:grid lg:auto-rows-[minmax(22rem,1fr)] lg:grid-cols-12 lg:gap-4"
    >
      {items.map((d, i) => (
        <BentoItem
          key={d.anchor || d.title}
          d={d}
          index={i}
          count={items.length}
          progress={stack ? scrollYProgress : null}
          span={SPANS[i % SPANS.length]}
          tall={i === 0 && items.length >= 3}
        />
      ))}
    </div>
  );
}

function BentoItem({
  d,
  index,
  count,
  progress,
  span,
  tall,
}: {
  d: Discipline;
  index: number;
  count: number;
  progress: MotionValue<number> | null;
  span: string;
  tall: boolean;
}) {
  // Stapel-Effekt: Karte i wird abgedeckt, während der Fortschritt von i/(n-1)
  // nach (i+1)/(n-1) läuft. Die letzte Karte bleibt unverändert.
  const seg = Math.max(count - 1, 1);
  const fallback = useMotionValue(0);
  const p = progress ?? fallback;
  // Bereiche müssen in [0,1] liegen (Motion beschleunigt über ScrollTimeline).
  const last = index >= count - 1;
  const range = last ? [0, 1] : [index / seg, Math.min((index + 1) / seg, 1)];
  const scale = useTransform(p, range, [1, last ? 1 : 0.92]);
  const dim = useTransform(p, range, [0, last ? 0 : 0.55]);

  return (
    <div className="contents">
      {/* Anker im normalen Fluss (mobil) bzw. auf der Rasterfläche der Kachel (Desktop). */}
      <span id={d.anchor || undefined} aria-hidden className="block h-0 scroll-mt-28 lg:absolute lg:inset-x-0 lg:top-0" />
      <motion.div
        className={cn(
          "sticky top-24 mb-6 h-[min(76svh,40rem)] origin-top lg:static lg:mb-0 lg:h-auto",
          span,
        )}
        style={progress ? { scale } : { scale: 1 }}
      >
        <Spotlight
          as="article"
          className={cn(
            "group/card relative isolate flex h-full flex-col justify-end overflow-hidden border border-sv-line bg-sv-ink",
            "transition-opacity duration-500 lg:group-hover/bento:opacity-60 lg:hover:!opacity-100 lg:focus-within:!opacity-100",
          )}
        >
          <div className="absolute inset-0 -z-10">
            <div className="relative h-full w-full transition-transform duration-[1.4s] ease-[cubic-bezier(.16,1,.3,1)] group-hover/card:scale-[1.04]">
              {d.mediaKind === "video" && d.mediaSrc ? (
                <LoopVideo src={d.mediaSrc} poster={d.posterSrc} />
              ) : d.mediaSrc ? (
                <Image src={d.mediaSrc} alt="" fill sizes="(min-width: 1024px) 60vw, 100vw" className="object-cover" />
              ) : null}
            </div>
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-sv-ink via-sv-ink/70 to-sv-ink/0" />
            <div aria-hidden className={cn("absolute inset-0 bg-gradient-to-r from-sv-ink/70 to-transparent", tall && "lg:hidden")} />
          </div>
          {progress ? <motion.div aria-hidden className="pointer-events-none absolute inset-0 z-10 bg-sv-ink" style={{ opacity: dim }} /> : null}

          <div className={cn("relative p-6 sm:p-10", tall && "lg:p-10")}>
            <h2 className={cn("text-[clamp(2.75rem,5vw,4.75rem)] text-sv-paper", tall && "lg:text-[clamp(3.5rem,6vw,6rem)]")}>{d.title}</h2>
            <p className="mt-4 max-w-xl text-[0.95rem] leading-relaxed text-sv-paper/80 sm:text-base">{d.lead}</p>
            {d.bullets.length ? (
              <ul className="mt-6 flex flex-wrap gap-2">
                {d.bullets.map((b, bi) => (
                  <li
                    key={b}
                    className="border border-sv-paper/15 bg-sv-ink/50 px-3 py-1.5 text-xs text-sv-paper/85 backdrop-blur-sm transition-[border-color,transform] duration-300 group-hover/card:border-sv-red-bright/50 lg:group-hover/card:-translate-y-0.5"
                    style={{ transitionDelay: `${bi * 40}ms` }}
                  >
                    {b}
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <span aria-hidden className="absolute inset-x-0 bottom-0 h-px origin-left scale-x-0 bg-sv-red-bright transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover/card:scale-x-100" />
        </Spotlight>
      </motion.div>
    </div>
  );
}
