"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Project } from "@/lib/site/portfolio-content";
import { HoverVideo } from "./hover-video";
import { trackPointer } from "./loop-video";

/** Projektkachel: Titelbild mit Vorschau-Loop, darunter Kategorie und Titel. */
export function ProjectCard({
  project,
  aspect = "aspect-[4/5]",
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  priority,
  className,
}: {
  project: Project;
  aspect?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={`/portfolio/${project.slug}`}
      onPointerMove={trackPointer}
      className={cn(
        "group block focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright",
        className,
      )}
    >
      <div className="relative overflow-hidden">
        <HoverVideo
          poster={project.cover}
          preview={project.coverPreview}
          alt={project.title}
          sizes={sizes}
          priority={priority}
          className={cn("w-full", aspect)}
          imageClassName="group-hover:scale-[1.04]"
        />
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
        <span aria-hidden className="sv-spot" />
      </div>
      <div className="mt-5 flex items-start justify-between gap-6">
        <div>
          <p className="text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-sv-dim">{project.category}</p>
          <h3 className="mt-2 text-4xl text-sv-paper transition-colors duration-300 group-hover:text-sv-red-bright sm:text-5xl">
            {project.title}
          </h3>
        </div>
        <span className="mt-1 shrink-0 text-xs tabular-nums text-sv-dim">{project.year}</span>
      </div>
    </Link>
  );
}
