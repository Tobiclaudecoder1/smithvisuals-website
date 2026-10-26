import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Project } from "@/lib/site/portfolio-content";
import { HoverVideo } from "./hover-video";

/** Projektkachel: Titelbild mit Vorschau-Loop, darunter Kategorie und Titel. */
export function ProjectCard({
  project,
  index,
  aspect = "aspect-[4/5]",
  sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw",
  priority,
  className,
}: {
  project: Project;
  index?: number;
  aspect?: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={`/portfolio/${project.slug}`}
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
        <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-black/0 to-black/10" />
        {typeof index === "number" ? (
          <span className="absolute left-4 top-4 text-[0.68rem] font-semibold tracking-[0.24em] text-sv-paper/80">
            {String(index + 1).padStart(2, "0")}
          </span>
        ) : null}
        <span className="absolute right-4 top-4 border border-sv-paper/30 bg-black/30 px-2.5 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.2em] text-sv-paper/90 backdrop-blur">
          {project.discipline === "foto" ? "Foto" : "Video"}
        </span>
        <span className="absolute inset-x-4 bottom-4 flex translate-y-2 items-center justify-between text-[0.7rem] font-semibold uppercase tracking-[0.22em] text-sv-paper opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100">
          Projekt ansehen <span aria-hidden>→</span>
        </span>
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
