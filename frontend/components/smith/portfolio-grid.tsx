"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { cn } from "@/lib/utils";
import type { Project } from "@/lib/site/portfolio-content";
import { usePrefersReducedMotion } from "@/components/site/motion";
import { useEmblaTween } from "./carousel-tween";
import { ArrowIcon, LoopVideo, useInView } from "./loop-video";
import { ProjectTile } from "./project-tile";

const FILTERS = [
  { key: "alle", label: "Alle" },
  { key: "video", label: "Video" },
  { key: "foto", label: "Foto" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

// Zeilen auf 12 Spalten: breit+schmal, drei hohe, schmal+breit — dann von vorn.
// Der Rest am Ende bekommt eine Zeile, die genau aufgeht.
const ROW_PATTERNS = [[7, 5], [4, 4, 4], [5, 7]];
const SPAN: Record<number, string> = { 4: "md:col-span-4", 5: "md:col-span-5", 7: "md:col-span-7", 12: "md:col-span-12" };
const HEIGHT: Record<number, string> = {
  1: "md:h-[clamp(22rem,40vw,38rem)]",
  2: "md:h-[clamp(20rem,34vw,32rem)]",
  3: "md:h-[clamp(24rem,38vw,36rem)]",
};

function layoutFor(count: number) {
  const out: { span: number; perRow: number }[] = [];
  let p = 0;
  while (out.length < count) {
    const left = count - out.length;
    let row = ROW_PATTERNS[p % ROW_PATTERNS.length];
    if (left < row.length) row = left === 1 ? [12] : left === 2 ? (p % 2 ? [5, 7] : [7, 5]) : [4, 4, 4];
    row.forEach((span) => out.push({ span, perRow: row.length }));
    p++;
  }
  return out;
}

/** Projekt-Bento mit Filter. Beim Filtern gleiten die Kacheln an ihre neuen Plätze. */
export function PortfolioGrid({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<FilterKey>("alle");
  const reduced = usePrefersReducedMotion();
  const visible = projects.filter((p) => filter === "alle" || p.discipline === filter);
  const count = (key: FilterKey) => projects.filter((p) => key === "alle" || p.discipline === key).length;
  const slots = layoutFor(visible.length);

  return (
    <div>
      <div role="group" aria-label="Projekte filtern" className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            aria-pressed={filter === f.key}
            className={cn(
              "relative min-h-11 border px-5 py-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.2em] transition-colors",
              filter === f.key
                ? "border-sv-paper bg-sv-paper text-sv-ink"
                : "border-sv-line text-sv-paper/70 hover:border-sv-paper/50 hover:text-sv-paper",
            )}
          >
            {f.label} <span className="ml-1 tabular-nums opacity-50">{count(f.key)}</span>
          </button>
        ))}
      </div>

      <LayoutGroup>
        <ul className="sv-bento mt-12 hidden grid-cols-12 gap-3 md:grid lg:gap-4">
          <AnimatePresence mode="popLayout" initial={false}>
            {visible.map((p, i) => {
              const slot = slots[i];
              return (
                <motion.li
                  key={p.slug}
                  layout={!reduced}
                  className={cn("relative min-h-0", SPAN[slot.span], HEIGHT[slot.perRow])}
                  initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, filter: "blur(6px)" }}
                  transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <ProjectTile
                    project={p}
                    priority={i < 2}
                    large={slot.span >= 7}
                    sizes={`(min-width: 768px) ${Math.round((slot.span / 12) * 100)}vw, 100vw`}
                  />
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </LayoutGroup>

      <FilmStrip key={filter} projects={visible} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Handy: Filmstreifen mit Tiefenschärfe. Die Karte in der Mitte ist scharf und
// spielt ihren Loop, die Nachbarn kippen leicht weg und werden unscharf.
// ---------------------------------------------------------------------------

function FilmStrip({ projects }: { projects: Project[] }) {
  const reduced = usePrefersReducedMotion();
  const [viewportRef, api] = useEmblaCarousel({ align: "center", containScroll: false, duration: 26 });
  const [selected, setSelected] = useState(0);
  const [wrapRef, inView] = useInView<HTMLElement>(0.5);
  useEmblaTween(api, { reduced, scale: 0.16, blur: 3, opacity: 0.45, rotate: 14 });

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setSelected(api.selectedScrollSnap());
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api]);

  const onKey = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        api?.scrollNext();
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        api?.scrollPrev();
      }
    },
    [api],
  );

  if (projects.length === 0) return null;
  const current = projects[Math.min(selected, projects.length - 1)];

  return (
    <section ref={wrapRef} aria-roledescription="carousel" aria-label="Projekte" className="-mx-5 mt-10 md:hidden">
      <div ref={viewportRef} tabIndex={0} onKeyDown={onKey} className="sv-embla py-2">
        <ul className="flex touch-pan-y">
          {projects.map((p, i) => (
            <li
              key={p.slug}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} von ${projects.length}: ${p.title}`}
              className="min-w-0 shrink-0 grow-0 basis-[70%] px-2"
              onClickCapture={(e) => {
                if (i !== selected) {
                  e.preventDefault();
                  api?.scrollTo(i);
                }
              }}
            >
              <div data-tween className="will-change-transform">
                <Link
                  href={`/portfolio/${p.slug}`}
                  tabIndex={i === selected ? 0 : -1}
                  className="relative block aspect-[3/4] overflow-hidden bg-[#0b0c0f] outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sv-red-bright"
                >
                  <LoopVideo
                    poster={p.cover}
                    preview={p.coverPreview}
                    alt={p.title}
                    sizes="80vw"
                    active={inView && i === selected}
                    priority={i === 0}
                    className="h-full w-full"
                  />
                  <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_55%,rgba(6,7,9,0.85)_100%)]" />
                  <span className="absolute left-3 top-3 border border-sv-paper/25 bg-black/35 px-2 py-1 text-[0.58rem] font-semibold uppercase tracking-[0.2em] text-sv-paper/85 backdrop-blur-sm">
                    {p.discipline === "foto" ? "Foto" : "Video"}
                  </span>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 px-5" aria-live="polite">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={current.slug}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8, filter: "blur(4px)" }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="text-[0.66rem] font-semibold uppercase tracking-[0.22em] text-sv-dim">
              {current.category} · <span className="tabular-nums">{current.year}</span>
            </p>
            <Link href={`/portfolio/${current.slug}`} className="mt-2 flex items-end justify-between gap-4">
              <span className="font-league text-[2.6rem] uppercase leading-[0.95] text-sv-paper">{current.title}</span>
              <span className="mb-1 flex h-11 w-11 shrink-0 items-center justify-center bg-sv-red text-white">
                <ArrowIcon />
              </span>
            </Link>
          </motion.div>
        </AnimatePresence>
        {/* Position als Filmstreifen-Spur statt Punkte: Länge = Anteil, Lage = Stelle. */}
        <div className="relative mt-6 h-px bg-sv-line" aria-hidden>
          <span
            className="absolute inset-y-[-1px] left-0 bg-sv-red-bright transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)]"
            style={{ width: `${100 / projects.length}%`, transform: `translateX(${selected * 100}%)` }}
          />
        </div>
      </div>
    </section>
  );
}
