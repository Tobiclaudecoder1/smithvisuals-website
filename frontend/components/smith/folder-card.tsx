"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import type { Project } from "@/lib/site/portfolio-content";
import { usePrefersReducedMotion } from "@/components/site/motion";

// ---------------------------------------------------------------------------
// Foto-Mappe nach dem Vorbild der Originalseite („Weitere Arbeiten“):
// Rückwand, drei Clips des Projekts, Vorderlasche mit Beschriftung.
// Geschlossen lugen die Clips nur heraus (beim Scrollen ein Stück weiter),
// geöffnet fächern sie auf und spielen ihre Vorschau-Loops.
//
// Öffnen: Maus-Hover, Tastaturfokus oder `open` von außen (Handy-Karussell:
// die Mappe in der Mitte ist offen). Auf Touch ohne `open` gilt wie im
// Original: erster Tap öffnet, zweiter Tap öffnet das Projekt.
// ---------------------------------------------------------------------------

const BACK_PATH =
  "M221 105.528C221 116.573 229.954 125.528 241 125.528H788C799.046 125.528 808 134.482 808 145.528V662C808 673.046 799.046 682 788 682H20C8.95432 682 0 673.046 0 662V20C0 8.95429 8.95431 0 20 0H201C212.046 0 221 8.9543 221 20V105.528Z";
const FRONT_PATH =
  "M788 62C799.046 62 808 70.9543 808 82V662C808 673.046 799.046 682 788 682H20C8.9543 682 0 673.046 0 662V196.116C0 185.071 8.9543 176.116 20 176.116H320.563C331.609 176.116 340.563 167.162 340.563 156.116V82C340.563 70.9543 349.518 62 360.563 62H788Z";

type Sheet = { poster: string; preview?: string; alt: string };

/** Drei Blätter für die Mappe: die ersten Medien des Projekts, notfalls das Titelbild. */
function pickSheets(project: Project): Sheet[] {
  const sheets: Sheet[] = project.media.slice(0, 3).map((m) =>
    m.kind === "video"
      ? { poster: m.poster || project.cover, preview: m.preview, alt: m.title || project.title }
      : { poster: m.src, alt: m.alt || project.title },
  );
  while (sheets.length < 3) sheets.push({ poster: project.cover, preview: project.coverPreview, alt: project.title });
  return sheets;
}

function mediaCount(project: Project): string {
  const videos = project.media.filter((m) => m.kind === "video").length;
  const photos = project.media.length - videos;
  const parts: string[] = [];
  if (videos) parts.push(`${videos} ${videos === 1 ? "Video" : "Videos"}`);
  if (photos) parts.push(`${photos} ${photos === 1 ? "Foto" : "Fotos"}`);
  return parts.join(" · ");
}

export function FolderCard({
  project,
  open: openProp,
  peek,
  sizes = "(min-width: 768px) 22vw, 60vw",
  className,
}: {
  project: Project;
  /** Von außen geöffnet (z. B. Mitte des Karussells). */
  open?: boolean;
  /** Scroll-gekoppeltes Herauslugen, 0 … 1. */
  peek?: MotionValue<number>;
  sizes?: string;
  className?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const reduced = usePrefersReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [tapped, setTapped] = useState(false);
  const open = !!openProp || hovered || focused || tapped;
  const sheets = pickSheets(project);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const [playing, setPlaying] = useState(false);

  // Leichte 3D-Neigung zum Zeiger, gefedert.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const rotY = useSpring(useTransform(px, [-0.5, 0.5], [-7, 7]), { stiffness: 160, damping: 18 });
  const rotX = useSpring(useTransform(py, [-0.5, 0.5], [6, -6]), { stiffness: 160, damping: 18 });
  const fallbackPeek = useMotionValue(0);

  // Clips laufen nur, solange die Mappe offen ist.
  useEffect(() => {
    const vids = videoRefs.current.filter((v): v is HTMLVideoElement => !!v);
    if (open && !reduced) {
      Promise.all(vids.map((v) => v.play().catch(() => {}))).then(() => setPlaying(true));
      return;
    }
    vids.forEach((v) => v.pause());
    const id = window.setTimeout(() => setPlaying(false), 0);
    return () => window.clearTimeout(id);
  }, [open, reduced]);

  // Touch-Vorschau schließt, sobald woanders getippt wird.
  useEffect(() => {
    if (!tapped) return;
    const close = (e: PointerEvent) => {
      if (!(e.target as HTMLElement).closest(`[data-folder="${uid}"]`)) setTapped(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [tapped, uid]);

  return (
    <Link
      href={`/portfolio/${project.slug}`}
      data-folder={uid}
      aria-label={`${project.title}, ${project.category}`}
      className={cn("group/folder block outline-none [perspective:1200px]", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHovered(true)}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        setHovered(false);
        px.set(0);
        py.set(0);
      }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || reduced) return;
        const r = e.currentTarget.getBoundingClientRect();
        px.set((e.clientX - r.left) / r.width - 0.5);
        py.set((e.clientY - r.top) / r.height - 0.5);
        e.currentTarget.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
        e.currentTarget.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
      }}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && setFocused(true)}
      onBlur={() => setFocused(false)}
      onClick={(e) => {
        // Touch ohne Hover: erster Tap zeigt nur die Vorschau.
        const canHover = window.matchMedia("(hover: hover)").matches;
        if (!canHover && !open) {
          e.preventDefault();
          setTapped(true);
        }
      }}
    >
      <motion.div
        className="sv-folder"
        data-open={open}
        style={{
          rotateX: reduced ? 0 : rotX,
          rotateY: reduced ? 0 : rotY,
          ["--peek" as string]: reduced ? 0 : (peek ?? fallbackPeek),
        }}
      >
        <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
          <defs>
            <linearGradient id={`${uid}-back`} x1="12%" y1="0%" x2="60%" y2="100%">
              <stop offset="0%" stopColor="#3d4047" />
              <stop offset="50%" stopColor="#23252b" />
              <stop offset="100%" stopColor="#121317" />
            </linearGradient>
            <linearGradient id={`${uid}-front`} x1="10%" y1="0%" x2="55%" y2="100%">
              <stop offset="0%" stopColor="#2e3036" />
              <stop offset="55%" stopColor="#16171b" />
              <stop offset="100%" stopColor="#09090b" />
            </linearGradient>
          </defs>
        </svg>

        <div aria-hidden className="sv-folder__glow" />
        <svg className="sv-folder__shell sv-folder__back" viewBox="0 0 808 682" preserveAspectRatio="none" aria-hidden>
          <path d={BACK_PATH} fill={`url(#${uid}-back)`} />
        </svg>

        <div className="sv-folder__photos" aria-hidden>
          {sheets.map((s, i) => (
            <figure key={i} className={cn("sv-folder__photo m-0", ["sv-folder__photo--a", "sv-folder__photo--b", "sv-folder__photo--c"][i])}>
              <Image src={s.poster} alt="" fill sizes={sizes} className="object-cover" />
              {s.preview ? (
                <video
                  ref={(el) => {
                    videoRefs.current[i] = el;
                  }}
                  src={s.preview}
                  muted
                  loop
                  playsInline
                  preload="none"
                  className={cn(
                    "absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500",
                    playing && open && "opacity-100",
                  )}
                />
              ) : null}
            </figure>
          ))}
        </div>

        <svg className="sv-folder__shell sv-folder__front" viewBox="0 0 808 682" preserveAspectRatio="none" aria-hidden>
          <path d={FRONT_PATH} fill={`url(#${uid}-front)`} />
        </svg>
        <span aria-hidden className="sv-folder__sheen" />

        {/* Beschriftung auf der Lasche, wie ein Etikett. */}
        <span className="absolute inset-x-[6%] bottom-[7%] z-20 flex items-end justify-between gap-[4cqw]">
          <span className="min-w-0">
            <span className="block text-[max(0.6rem,2.4cqw)] font-semibold uppercase tracking-[0.2em] text-sv-dim">
              {project.category}
            </span>
            <span className="mt-[1.5cqw] block font-league text-[max(1.6rem,9cqw)] uppercase leading-[0.95] text-sv-paper transition-colors duration-300 group-hover/folder:text-sv-red-bright group-focus-visible/folder:text-sv-red-bright">
              {project.title}
            </span>
          </span>
          <span className="shrink-0 pb-[1cqw] text-right text-[max(0.6rem,2.3cqw)] uppercase tracking-[0.16em] text-sv-paper/60 tabular-nums">
            {mediaCount(project)}
          </span>
        </span>
        <span
          aria-hidden
          className="absolute inset-0 z-30 rounded-[2.5cqw] outline-2 outline-offset-4 outline-sv-red-bright [outline-style:none] group-focus-visible/folder:[outline-style:solid]"
        />
      </motion.div>
    </Link>
  );
}
