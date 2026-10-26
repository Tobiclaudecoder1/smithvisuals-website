"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { motion, useScroll, useTransform } from "motion/react";
import { cn } from "@/lib/utils";
import type { Project } from "@/lib/site/portfolio-content";
import { usePrefersReducedMotion } from "@/components/site/motion";
import { ArrowIcon, LoopVideo, trackPointer } from "./loop-video";

/**
 * Projektkachel fürs Bento: füllt ihre Rasterzelle, Bild wandert beim Scrollen
 * leicht im Rahmen (Parallaxe), Loop läuft beim Überfahren oder Fokus,
 * Lichtkegel folgt dem Zeiger. Größe und Position bestimmt das Raster.
 */
export function ProjectTile({
  project,
  sizes,
  priority,
  large,
}: {
  project: Project;
  sizes: string;
  priority?: boolean;
  large?: boolean;
}) {
  const ref = useRef<HTMLAnchorElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const [hot, setHot] = useState(false);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], reduced ? ["0%", "0%"] : ["-6%", "6%"]);

  return (
      <Link
        ref={ref}
        href={`/portfolio/${project.slug}`}
        onPointerMove={trackPointer}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHot(true)}
        onPointerLeave={() => setHot(false)}
        onFocus={() => setHot(true)}
        onBlur={() => setHot(false)}
        className="group relative block h-full w-full overflow-hidden bg-[#0b0c0f] outline-none transition-[opacity,filter] duration-500 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sv-red-bright"
      >
        <motion.div className="absolute inset-[-7%_0]" style={{ y }}>
          <LoopVideo
            poster={project.cover}
            preview={project.coverPreview}
            alt={project.title}
            sizes={sizes}
            active={hot}
            priority={priority}
            className="h-full w-full"
            imageClassName="duration-[1.4s] group-hover:scale-[1.04]"
          />
        </motion.div>
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,7,9,0.35)_0%,transparent_30%,transparent_50%,rgba(6,7,9,0.85)_100%)]" />
        <span aria-hidden className="sv-spot" />

        <span className="absolute left-4 top-4 border border-sv-paper/25 bg-black/35 px-2.5 py-1 text-[0.6rem] font-semibold uppercase tracking-[0.2em] text-sv-paper/85 backdrop-blur-sm lg:left-5 lg:top-5">
          {project.discipline === "foto" ? "Foto" : "Video"}
        </span>

        <span className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-6 lg:inset-x-6 lg:bottom-6">
          <span className="min-w-0">
            <span className="block text-[0.66rem] font-semibold uppercase tracking-[0.22em] text-sv-paper/65">
              {project.category} · <span className="tabular-nums">{project.year}</span>
            </span>
            <span
              className={cn(
                "mt-2 block font-league uppercase text-sv-paper transition-colors duration-300 group-hover:text-sv-red-bright",
                large ? "text-[clamp(2.6rem,4.6vw,4.75rem)]" : "text-[clamp(1.9rem,2.8vw,3rem)]",
                "leading-[0.95]",
              )}
            >
              {project.title}
            </span>
          </span>
          <span className="mb-1 flex h-11 w-11 shrink-0 translate-y-2 items-center justify-center border border-sv-paper/30 text-sv-paper opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:border-sv-red group-hover:bg-sv-red group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
            <ArrowIcon />
          </span>
        </span>
      </Link>
  );
}
