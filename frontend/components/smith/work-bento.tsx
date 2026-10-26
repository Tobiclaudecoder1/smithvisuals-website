"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { motion, type PanInfo } from "motion/react";
import { cn } from "@/lib/utils";
import type { Project } from "@/lib/site/portfolio-content";
import { usePrefersReducedMotion } from "@/components/site/motion";
import { ArrowIcon, LoopVideo, useInView } from "./loop-video";
import { ProjectTile } from "./project-tile";

// ---------------------------------------------------------------------------
// Ausgewählte Arbeiten. Desktop: Bento-Raster aus gemischten Formaten, das sich
// beim Hereinscrollen wie eine Blende von unten öffnet; Clip läuft beim
// Überfahren, das Bild wandert im Rahmen leicht gegen die Scrollrichtung.
// Handy: Kartenstapel zum Durchwischen.
// ---------------------------------------------------------------------------

// Raster auf 12 Spalten: groß + quadratisch oben, hoch · quer · hoch darunter.
const SLOTS = [
  "col-span-7 row-span-3",
  "col-span-5 row-span-3",
  "col-span-3 row-span-3",
  "col-span-6 row-span-3",
  "col-span-3 row-span-3",
];
const SLOT_SIZES = ["58vw", "42vw", "25vw", "50vw", "25vw"];

export function WorkBento({ projects }: { projects: Project[] }) {
  return (
    <>
      <ul className="sv-bento mt-16 hidden auto-rows-[clamp(8.5rem,12.5vw,12.5rem)] grid-cols-12 gap-3 md:grid lg:gap-4">
        {projects.map((p, i) => (
          <BentoTile key={p.slug} project={p} index={i} className={SLOTS[i % SLOTS.length]} sizes={`(min-width: 768px) ${SLOT_SIZES[i % SLOT_SIZES.length]}, 100vw`} />
        ))}
      </ul>
      <WorkDeck projects={projects} />
    </>
  );
}

function BentoTile({ project, index, className, sizes }: { project: Project; index: number; className: string; sizes: string }) {
  const reduced = usePrefersReducedMotion();
  return (
    // Beobachtet wird das <li>, die Blende sitzt innen: ein Element mit
    // clip-path inset(100%) meldet der IntersectionObserver nie als sichtbar.
    <motion.li
      className={cn("relative min-h-0", className)}
      initial={reduced ? false : "closed"}
      whileInView="open"
      viewport={{ once: true, amount: 0.25 }}
    >
      <motion.div
        className="h-full"
        variants={{ closed: { clipPath: "inset(100% 0% 0% 0%)" }, open: { clipPath: "inset(0% 0% 0% 0%)" } }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: (index % 3) * 0.09 }}
      >
        <ProjectTile project={project} sizes={sizes} priority={index === 0} large={index === 0} />
      </motion.div>
    </motion.li>
  );
}

// ---------------------------------------------------------------------------
// Kartenstapel (Handy): oberste Karte nach links wischen = nächste, nach rechts
// = vorige. Die weggewischte Karte schiebt sich unter den Stapel. Pfeiltasten
// funktionieren, sobald der Stapel Fokus hat.
// ---------------------------------------------------------------------------

function WorkDeck({ projects }: { projects: Project[] }) {
  const n = projects.length;
  const [top, setTop] = useState(0);
  const reduced = usePrefersReducedMotion();
  const [deckRef, inView] = useInView<HTMLDivElement>(0.5);
  const draggedRef = useRef(false);

  const go = (dir: 1 | -1) => setTop((t) => (t + dir + n) % n);
  const onDragEnd = (_: unknown, info: PanInfo) => {
    const swipe = Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 500;
    if (swipe) go(info.offset.x < 0 ? 1 : -1);
    window.setTimeout(() => (draggedRef.current = false), 0);
  };

  if (n === 0) return null;
  const next = projects[(top + 1) % n];

  return (
    <section aria-roledescription="carousel" aria-label="Ausgewählte Arbeiten" className="mt-12 md:hidden">
      <div
        ref={deckRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") {
        e.preventDefault();
        go(1);
      }
          if (e.key === "ArrowLeft") {
        e.preventDefault();
        go(-1);
      }
        }}
        className="relative aspect-[4/5] w-full outline-none focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-sv-red-bright"
      >
        {projects.map((p, i) => {
          const depth = (i - top + n) % n;
          const isTop = depth === 0;
          const visible = depth < 3;
          const tilt = depth === 0 ? 0 : depth % 2 ? 3 : -2.5;
          return (
            <motion.div
              key={p.slug}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} von ${n}: ${p.title}`}
              aria-hidden={!isTop}
              className="absolute inset-0 touch-pan-y"
              style={{ zIndex: n - depth }}
              drag={isTop ? "x" : false}
              dragSnapToOrigin
              dragElastic={0.7}
              onDragStart={() => (draggedRef.current = true)}
              onDragEnd={onDragEnd}
              animate={{
                x: 0,
                y: reduced ? 0 : Math.min(depth, 3) * 26,
                scale: reduced ? 1 : 1 - Math.min(depth, 3) * 0.045,
                rotate: reduced ? 0 : tilt,
                opacity: visible ? 1 - depth * 0.18 : 0,
              }}
              whileDrag={{ scale: 1.02, rotate: 0 }}
              transition={{ type: "spring", stiffness: 260, damping: 30 }}
            >
              <Link
                href={`/portfolio/${p.slug}`}
                tabIndex={isTop ? 0 : -1}
                draggable={false}
                onClickCapture={(e) => {
                  if (draggedRef.current || !isTop) e.preventDefault();
                }}
                className="relative block h-full w-full overflow-hidden bg-[#0b0c0f] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)] outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sv-red-bright"
              >
                <LoopVideo
                  poster={p.cover}
                  preview={p.coverPreview}
                  alt={p.title}
                  sizes="92vw"
                  active={isTop && inView}
                  priority={i === 0}
                  className="pointer-events-none h-full w-full"
                />
                <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,7,9,0.3)_0%,transparent_35%,rgba(6,7,9,0.9)_100%)]" />
                <span className="absolute left-4 top-4 border border-sv-paper/25 bg-black/35 px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-sv-paper/85 backdrop-blur-sm">
                  {p.discipline === "foto" ? "Foto" : "Video"}
                </span>
                <span className={cn("absolute inset-x-5 bottom-5 transition-opacity duration-300", !isTop && "opacity-0")}>
                  <span className="block text-[0.64rem] font-semibold uppercase tracking-[0.22em] text-sv-paper/65">
                    {p.category} · <span className="tabular-nums">{p.year}</span>
                  </span>
                  <span className="mt-2 block font-league text-[2.6rem] uppercase leading-[0.95] text-sv-paper">{p.title}</span>
                </span>
              </Link>
            </motion.div>
          );
        })}
      </div>

      <div className="mt-20 flex items-center justify-between gap-4 border-t border-sv-line pt-5">
        <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-sv-dim" aria-live="polite">
          <span className="tabular-nums text-sv-paper">{top + 1}</span> / <span className="tabular-nums">{n}</span>
        </p>
        <button
          type="button"
          onClick={() => go(1)}
          className="flex min-h-11 items-center gap-3 text-right text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-sv-paper"
        >
          <span>
            <span className="block text-sv-dim">Als Nächstes</span>
            <span className="block">{next.title}</span>
          </span>
          <ArrowIcon className="text-sv-red-bright" />
        </button>
      </div>
    </section>
  );
}
