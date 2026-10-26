"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/components/site/motion";

/**
 * Standbild plus stummer Loop, gesteuert von außen: `active` startet den Loop,
 * alles andere pausiert ihn. Anders als HoverVideo hört die Komponente nicht
 * selbst auf Maus oder Sichtbarkeit — Karussell, Ordner und Bento-Kachel
 * entscheiden, wann ihr Clip läuft. Das Video lädt erst beim ersten Abspielen.
 */
export function LoopVideo({
  poster,
  preview,
  alt,
  sizes,
  active,
  priority,
  className,
  imageClassName,
}: {
  poster: string;
  preview?: string;
  alt: string;
  sizes: string;
  active: boolean;
  priority?: boolean;
  className?: string;
  imageClassName?: string;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const reduced = usePrefersReducedMotion();
  const shouldPlay = active && !!preview && !reduced;

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (shouldPlay) {
      video
        .play()
        .then(() => setPlaying(true))
        .catch(() => {});
      return;
    }
    video.pause();
    // Asynchron zurücksetzen, damit das Standbild weich zurückblendet.
    const id = window.setTimeout(() => setPlaying(false), 0);
    return () => window.clearTimeout(id);
  }, [shouldPlay]);

  return (
    <div className={cn("relative overflow-hidden bg-sv-ink", className)}>
      <Image
        src={poster}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn(
          "object-cover transition-[transform,opacity] duration-700 ease-[cubic-bezier(.16,1,.3,1)]",
          playing && shouldPlay && "opacity-0",
          imageClassName,
        )}
      />
      {preview ? (
        <video
          ref={videoRef}
          src={preview}
          muted
          loop
          playsInline
          preload="none"
          aria-hidden
          className={cn(
            "absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-500",
            playing && shouldPlay && "opacity-100",
          )}
        />
      ) : null}
    </div>
  );
}

/** Lichtkegel, der dem Zeiger folgt: setzt --mx/--my direkt am Element, ohne Re-Render. */
export function trackPointer(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
  el.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
}

/** Feiner Pfeil als SVG, eine Strichstärke für alle Kacheln. */
export function ArrowIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square" aria-hidden className={cn("h-4 w-4", className)}>
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  );
}

/** Sichtbarkeit eines Elements als State (z. B. Karussell im Bild → Clip darf laufen). */
export function useInView<T extends HTMLElement>(threshold = 0.4) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
}
