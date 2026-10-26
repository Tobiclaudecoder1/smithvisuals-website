"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Project } from "@/lib/site/portfolio-content";
import { ProjectCard } from "./project-card";

const FILTERS = [
  { key: "alle", label: "Alle" },
  { key: "video", label: "Video" },
  { key: "foto", label: "Foto" },
] as const;

type FilterKey = (typeof FILTERS)[number]["key"];

/** Projekt-Raster mit Filter. Jede zweite Spalte versetzt, wie ein Kontaktbogen. */
export function PortfolioGrid({ projects }: { projects: Project[] }) {
  const [filter, setFilter] = useState<FilterKey>("alle");
  const visible = projects.filter((p) => filter === "alle" || p.discipline === filter);
  const count = (key: FilterKey) => projects.filter((p) => key === "alle" || p.discipline === key).length;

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
              "border px-5 py-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.2em] transition-colors",
              filter === f.key
                ? "border-sv-paper bg-sv-paper text-sv-ink"
                : "border-sv-line text-sv-paper/70 hover:border-sv-paper/50 hover:text-sv-paper",
            )}
          >
            {f.label} <span className="ml-1 opacity-50">{count(f.key)}</span>
          </button>
        ))}
      </div>

      <ul className="mt-14 grid gap-x-8 gap-y-16 sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((p, i) => (
          <li key={p.slug} className={cn(i % 3 === 1 && "lg:mt-24", i % 2 === 1 && "sm:max-lg:mt-16")}>
            <ProjectCard project={p} index={projects.indexOf(p)} priority={i < 3} />
          </li>
        ))}
      </ul>
    </div>
  );
}
