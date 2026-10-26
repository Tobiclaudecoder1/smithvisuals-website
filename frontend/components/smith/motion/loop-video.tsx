"use client";

import { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/components/site/motion";
import { cn } from "@/lib/utils";

/**
 * Stummer Endlos-Loop, der nur läuft, solange er sichtbar ist. Offscreen und
 * in Hintergrund-Tabs pausiert er; bei reduzierter Bewegung bleibt das
 * Standbild stehen.
 */
export function LoopVideo({ src, poster, className }: { src: string; poster?: string; className?: string }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const video = ref.current;
    if (!video || reduced) return;
    let visible = false;
    const sync = () => {
      if (visible && !document.hidden) video.play().catch(() => {});
      else video.pause();
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: 0.25 },
    );
    io.observe(video);
    document.addEventListener("visibilitychange", sync);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [reduced]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster || undefined}
      muted
      loop
      playsInline
      preload={reduced ? "none" : "metadata"}
      aria-hidden
      tabIndex={-1}
      className={cn("h-full w-full object-cover", className)}
    />
  );
}
