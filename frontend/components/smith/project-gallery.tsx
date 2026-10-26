"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import type { ProjectMedia } from "@/lib/site/portfolio-content";
import { HoverVideo } from "./hover-video";
import { VideoPlayer } from "./video-player";

/**
 * Medien eines Projekts als Raster plus Vollbild-Ansicht. Videos laufen im
 * Raster als stummer Loop und in der Vollbild-Ansicht mit Ton im eigenen
 * Player (`VideoPlayer`).
 * Tastatur: Pfeile blättern, Esc schließt; Wischen auf Touch-Geräten.
 * Im Video: Leertaste/K Play-Pause, Umschalt+Pfeile oder J/L spulen 5 s,
 * M Ton, F Vollbild — die nackten Pfeiltasten bleiben fürs Blättern.
 */
export function ProjectGallery({ media, projectTitle }: { media: ProjectMedia[]; projectTitle: string }) {
  const [open, setOpen] = useState<number | null>(null);
  const items = media.filter((m) => m && m.src);
  const hasVertical = items.some((m) => m.format === "vertical");
  const hasLandscape = items.some((m) => m.format !== "vertical");
  // Reine Reel-Projekte als gleichmäßige Hochformat-Reihe, gemischte als Masonry.
  const layout = hasVertical && !hasLandscape ? "reels" : hasLandscape && !hasVertical ? "wide" : "mixed";

  return (
    <>
      <ul
        className={cn(
          layout === "reels" && "grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4",
          layout === "wide" && "grid gap-3 sm:gap-5 md:grid-cols-2",
          layout === "mixed" && "columns-1 gap-3 sm:columns-2 sm:gap-5 lg:columns-3 [&>li]:mb-3 sm:[&>li]:mb-5",
        )}
      >
        {items.map((m, i) => {
          const label = m.title || m.alt || `${projectTitle} ${i + 1}`;
          const ratio = m.format === "vertical" ? (m.kind === "image" ? "aspect-[2/3]" : "aspect-[9/16]") : m.kind === "image" ? "aspect-[3/2]" : "aspect-video";
          return (
            <li key={`${m.src}-${i}`} className="break-inside-avoid">
              <button
                type="button"
                onClick={() => setOpen(i)}
                className="group relative block w-full overflow-hidden text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright"
                aria-label={`${label} ${m.kind === "video" ? "abspielen" : "vergrößern"}`}
              >
                {m.kind === "video" ? (
                  <HoverVideo
                    poster={m.poster || m.src}
                    preview={m.preview}
                    alt={label}
                    sizes="(min-width: 1280px) 25vw, (min-width: 768px) 33vw, 50vw"
                    className={cn("w-full", ratio)}
                    imageClassName="group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className={cn("relative w-full overflow-hidden", ratio)}>
                    <Image
                      src={m.src}
                      alt={m.alt || label}
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(.22,1,.36,1)] group-hover:scale-[1.04]"
                    />
                  </div>
                )}
                <span aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent opacity-80 transition-opacity duration-500 group-hover:opacity-100" />
                <span aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
                  <span className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-sv-paper/90">
                    {m.title || ""}
                  </span>
                  {m.kind === "video" ? (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-white/40 bg-black/30 transition-colors duration-300 group-hover:border-sv-red-bright group-hover:bg-sv-red">
                      <PlayIcon />
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {open !== null ? (
        <Lightbox items={items} index={open} onIndex={setOpen} onClose={() => setOpen(null)} projectTitle={projectTitle} />
      ) : null}
    </>
  );
}

function Lightbox({
  items,
  index,
  onIndex,
  onClose,
  projectTitle,
}: {
  items: ProjectMedia[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  projectTitle: string;
}) {
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const touchX = useRef<number | null>(null);
  const item = items[index];
  const go = useCallback(
    (delta: number) => onIndex((index + delta + items.length) % items.length),
    [index, items.length, onIndex],
  );

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Was der Player schon behandelt hat (Spulen mit Umschalt+Pfeil), bleibt dort.
      if (e.defaultPrevented) return;
      // Esc im Vollbild beendet nur das Vollbild, nicht die Lightbox.
      if (e.key === "Escape" && !document.fullscreenElement) onClose();
      if (e.shiftKey) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${projectTitle}: ${item.title || item.alt || `Medium ${index + 1}`}`}
      tabIndex={-1}
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/95 outline-none backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      onTouchStart={(e) => {
        touchX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        const end = e.changedTouches[0]?.clientX;
        if (start == null || end == null) return;
        if (Math.abs(end - start) > 50) go(end < start ? 1 : -1);
        touchX.current = null;
      }}
    >
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4 sm:p-6">
        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-sv-paper/70">
          <span className="tabular-nums">
            {index + 1} / {items.length}
          </span>
          {item.title ? <span className="ml-4 text-sv-paper">{item.title}</span> : null}
        </p>
        <button
          type="button"
          onClick={onClose}
          className="flex h-11 w-11 items-center justify-center border border-white/20 text-sv-paper transition-colors hover:border-sv-red-bright hover:bg-sv-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sv-red-bright"
          aria-label="Schließen"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </div>

      <div
        className={cn(
          "relative flex max-h-[82vh] w-full items-center justify-center px-4",
          // Die Blätter-Buttons sitzen am Bildschirmrand; Querformat braucht
          // daneben Luft, Hochformat ist ohnehin schmal genug.
          item.format === "vertical" ? "max-w-[calc(46vh+2rem)]" : "max-w-6xl sm:px-24",
        )}
      >
        {item.kind === "video" ? (
          <VideoPlayer
            key={item.src}
            src={item.src}
            poster={item.poster}
            format={item.format === "vertical" ? "vertical" : "landscape"}
            autoPlay
            keyboard="global"
            arrowSeek={false}
            maxHeight="82vh"
          />
        ) : (
          // eslint-disable-next-line @next/next/no-img-element -- Vollbild in Originalgröße, kein Zuschnitt
          <img key={item.src} src={item.src} alt={item.alt || item.title || ""} className="max-h-[82vh] w-auto object-contain" />
        )}
      </div>

      {items.length > 1 ? (
        <>
          <NavButton side="left" onClick={() => go(-1)} />
          <NavButton side="right" onClick={() => go(1)} />
        </>
      ) : null}
    </div>
  );
}

function NavButton({ side, onClick }: { side: "left" | "right"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Vorheriges Medium" : "Nächstes Medium"}
      className={cn(
        "absolute top-1/2 hidden h-14 w-14 -translate-y-1/2 items-center justify-center border border-white/20 text-sv-paper transition-colors hover:border-sv-red-bright hover:bg-sv-red focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sv-red-bright sm:flex",
        side === "left" ? "left-4" : "right-4",
      )}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
        <path d={side === "left" ? "M15 5l-7 7 7 7" : "M9 5l7 7-7 7"} />
      </svg>
    </button>
  );
}

export function PlayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("ml-0.5 h-4 w-4", className)} fill="currentColor" aria-hidden>
      <path d="M8 5.5v13l11-6.5z" />
    </svg>
  );
}
