"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { usePrefersReducedMotion } from "@/components/site/motion";

/**
 * Standbild mit stummem Vorschau-Loop. Auf Geräten mit Maus startet der Loop
 * beim Überfahren, auf Touch-Geräten, sobald die Kachel zur Hälfte im Bild ist.
 * Das Video lädt erst beim ersten Abspielen (`preload="none"`), die Seite
 * bleibt damit auch mit vielen Kacheln leicht.
 */
export function HoverVideo({
  poster,
  preview,
  alt,
  sizes,
  className,
  imageClassName,
  priority,
}: {
  poster: string;
  preview?: string;
  alt: string;
  sizes: string;
  className?: string;
  imageClassName?: string;
  priority?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const el = wrapRef.current;
    const video = videoRef.current;
    if (!el || !video || !preview || reduced) return;

    const hover = window.matchMedia("(hover: hover)").matches;
    const play = () => {
      video.play().then(() => setPlaying(true)).catch(() => {});
    };
    const stop = () => {
      video.pause();
      setPlaying(false);
    };

    if (hover) {
      // Die Kachel sitzt meist in einem Link — auf ihn hören, nicht nur aufs Bild.
      const target = (el.closest("a,button") as HTMLElement | null) ?? el;
      target.addEventListener("mouseenter", play);
      target.addEventListener("mouseleave", stop);
      target.addEventListener("focus", play);
      target.addEventListener("blur", stop);
      return () => {
        target.removeEventListener("mouseenter", play);
        target.removeEventListener("mouseleave", stop);
        target.removeEventListener("focus", play);
        target.removeEventListener("blur", stop);
      };
    }

    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : stop()), {
      threshold: 0.55,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [preview, reduced]);

  return (
    <div ref={wrapRef} className={cn("relative overflow-hidden bg-sv-ink", className)}>
      <Image
        src={poster}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn(
          "object-cover transition-[transform,opacity] duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)]",
          playing && "opacity-0",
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
            playing && "opacity-100",
          )}
        />
      ) : null}
    </div>
  );
}
