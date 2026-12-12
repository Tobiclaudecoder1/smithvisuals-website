"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import useEmblaCarousel from "embla-carousel-react";
import { useScroll, useTransform } from "motion/react";
import { cn } from "@/lib/utils";
import type { Project } from "@/lib/site/portfolio-content";
import { usePrefersReducedMotion } from "@/components/site/motion";
import { FolderCard } from "./folder-card";
import { useEmblaTween } from "./carousel-tween";

/**
 * „Weitere Arbeiten“ als Foto-Mappen. Desktop: eine Reihe klein/groß/klein wie
 * auf der Originalseite, die Clips lugen beim Hereinscrollen heraus.
 * Handy: Karussell, die Mappe in der Mitte öffnet sich von selbst.
 */
export function MoreWork({ title, projects }: { title: string; projects: Project[] }) {
  const rowRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({ target: rowRef, offset: ["start end", "center center"] });
  const peek = useTransform(scrollYProgress, [0.2, 1], [0, 1], { clamp: true });

  if (projects.length === 0) return null;

  return (
    <div className="mt-28 sm:mt-40">
      <h3 className="text-center text-[clamp(2.6rem,5.5vw,4.75rem)] text-sv-paper">{title}</h3>

      <div
        ref={rowRef}
        className="mx-auto hidden max-w-6xl flex-wrap items-end justify-center gap-x-[4%] gap-y-24 pt-[clamp(7rem,13vw,12rem)] md:flex"
      >
        {projects.map((p, i) => {
          const large = projects.length >= 3 ? i % 3 === 1 : i === 0;
          return (
            <FolderCard
              key={p.slug}
              project={p}
              peek={peek}
              sizes={large ? "(min-width: 1024px) 24vw, 30vw" : "(min-width: 1024px) 18vw, 24vw"}
              className={large ? "w-[clamp(15rem,27vw,25rem)]" : "w-[clamp(11rem,20vw,18rem)]"}
            />
          );
        })}
      </div>

      <FolderCarousel projects={projects} />
    </div>
  );
}

function FolderCarousel({ projects }: { projects: Project[] }) {
  const reduced = usePrefersReducedMotion();
  const [viewportRef, api] = useEmblaCarousel({ align: "center", containScroll: false, skipSnaps: false, duration: 28 });
  const [selected, setSelected] = useState(0);
  useEmblaTween(api, { reduced, scale: 0.2, blur: 2, opacity: 0.55 });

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

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Weitere Arbeiten"
      className="-mx-5 mt-6 md:hidden"
    >
      <div ref={viewportRef} tabIndex={0} onKeyDown={onKey} className="sv-embla pt-[46vw]">
        <ul className="flex touch-pan-y">
          {projects.map((p, i) => (
            <li
              key={p.slug}
              role="group"
              aria-roledescription="slide"
              aria-label={`${i + 1} von ${projects.length}`}
              className="min-w-0 shrink-0 grow-0 basis-[68%] px-3"
              onClickCapture={(e) => {
                // Seitliche Mappe antippen: erst in die Mitte holen, dort öffnet sie sich.
                if (i !== selected) {
                  e.preventDefault();
                  e.stopPropagation();
                  api?.scrollTo(i);
                }
              }}
            >
              <div data-tween>
                <FolderCard project={p} open={i === selected} sizes="45vw" />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-6 px-5 text-center text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-sv-dim" aria-live="polite">
        <span className="text-sv-paper tabular-nums">{selected + 1}</span>
        <span className="mx-2">/</span>
        <span className="tabular-nums">{projects.length}</span>
        <span className={cn("ml-4 text-sv-dim/80")}>Wischen zum Blättern</span>
      </p>
    </section>
  );
}
