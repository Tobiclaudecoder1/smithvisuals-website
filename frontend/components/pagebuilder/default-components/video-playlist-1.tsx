"use client";

import { cn } from "@/lib/utils";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type VideoPlaylistItem = {
  id: string;
  src: string;
  title: string;
  description?: string;
  thumbnailSrc?: string;
  duration?: string;
  tag?: string;
};

export type VideoPlaylist1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  videos?: VideoPlaylistItem[];
  autoPlay?: boolean;
  className?: string;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function isYouTubeUrl(src: string) {
  return src.includes("youtube.com") || src.includes("youtu.be");
}

function getYouTubeEmbedUrl(src: string, autoplay = false) {
  const match = src.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]+)/,
  );
  const id = match?.[1] ?? "";
  const params = new URLSearchParams({
    rel: "0",
    modestbranding: "1",
    ...(autoplay ? { autoplay: "1" } : {}),
  });
  return `https://www.youtube.com/embed/${id}?${params.toString()}`;
}

function getYouTubeThumbnail(src: string) {
  const match = src.match(
    /(?:youtube\.com\/(?:watch\?v=|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]+)/,
  );
  const id = match?.[1];
  return id ? `https://i.ytimg.com/vi/${id}/mqdefault.jpg` : null;
}

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function PlayIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M8 5v14l11-7z" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

const DEFAULT_VIDEOS: VideoPlaylistItem[] = [
  {
    id: "video-placeholder-1",
    src: "",
    title: "Video 1",
    description: "Beschreibung des ersten Videos.",
    duration: "0:00",
    tag: "Praxis",
  },
];

export default function VideoPlaylist1({
  label,
  title,
  subtitle,
  videos,
  autoPlay = false,
  className,
}: VideoPlaylist1Props) {
  const safeVideos = Array.isArray(videos) && videos.length > 0 ? videos : DEFAULT_VIDEOS;
  const [activeId, setActiveId] = useState(safeVideos[0]?.id ?? "");
  const [opacity, setOpacity] = useState(1);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [forceAutoPlay, setForceAutoPlay] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const transitionRef = useRef(false);
  const userClickedRef = useRef(false);

  const activeItem = safeVideos.find((v) => v.id === activeId) ?? safeVideos[0];

  const switchTo = useCallback(
    (id: string) => {
      if (id === activeId || transitionRef.current) return;
      userClickedRef.current = true;
      setForceAutoPlay(true);
      transitionRef.current = true;
      setPendingId(id);
      setOpacity(0);
    },
    [activeId],
  );

  useEffect(() => {
    if (opacity === 0 && pendingId !== null) {
      const t = setTimeout(() => {
        setActiveId(pendingId);
        setPendingId(null);
        setOpacity(1);
        transitionRef.current = false;
      }, 240);
      return () => clearTimeout(t);
    }
  }, [opacity, pendingId]);

  // Auto-play video when it becomes active (always on user click, or when autoPlay is on)
  useEffect(() => {
    const shouldPlay = autoPlay || userClickedRef.current;
    if (shouldPlay && videoRef.current && !isYouTubeUrl(activeItem?.src ?? "")) {
      void videoRef.current.play().catch(() => {});
    }
    userClickedRef.current = false;
  }, [activeId, autoPlay, activeItem?.src]);

  if (!activeItem) return null;

  const isYT = isYouTubeUrl(activeItem.src);

  return (
    <section className={cn("px-4 py-14 md:py-20", className)}>
      <div className="mx-auto w-full max-w-7xl">
        {/* Section header */}
        {(label || title || subtitle) ? (
          <div className="mb-8 max-w-3xl">
            {label ? <p className="text-xs uppercase tracking-[0.24em] text-primary">{label}</p> : null}
            {title ? (
              <h2 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">
                {title}
              </h2>
            ) : null}
            {subtitle ? <p className="mt-3 text-sm text-muted-foreground md:text-base">{subtitle}</p> : null}
          </div>
        ) : null}

        {/* Player + Playlist */}
        <div className="flex flex-col gap-4">
          {/* ── Main player ── */}
          <div
            className="overflow-hidden rounded-2xl border border-border/60 bg-black shadow-2xl"
            style={{ opacity, transition: "opacity 240ms cubic-bezier(0.4,0,0.2,1)" }}
          >
            {/* Video */}
            <div className="relative aspect-video w-full bg-black">
              {activeItem.src ? (
                isYT ? (
                  <iframe
                    key={activeId}
                    src={getYouTubeEmbedUrl(activeItem.src, autoPlay || forceAutoPlay)}
                    title={activeItem.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="absolute inset-0 h-full w-full border-0"
                  />
                ) : (
                  <video
                    ref={videoRef}
                    key={activeId}
                    src={activeItem.src}
                    controls
                    playsInline
                    preload="metadata"
                    className="absolute inset-0 h-full w-full object-contain"
                  />
                )
              ) : (
                /* Placeholder when no src */
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-linear-to-br from-zinc-900 to-zinc-950">
                  <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/5">
                    <PlayIcon className="h-7 w-7 text-white/40 ml-1" />
                  </div>
                  <p className="text-xs text-white/30">Kein Video hinterlegt</p>
                </div>
              )}
            </div>

            {/* Player info */}
            <div className="px-4 py-3 sm:px-5 sm:py-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {activeItem.tag && (
                    <span className="mb-1.5 inline-block rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-widest text-primary">
                      {activeItem.tag}
                    </span>
                  )}
                  <p className="truncate text-sm font-semibold text-white sm:text-base">
                    {activeItem.title}
                  </p>
                  {activeItem.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-white/50">
                      {activeItem.description}
                    </p>
                  )}
                </div>
                {activeItem.duration && (
                  <span className="shrink-0 rounded-md bg-white/5 px-2 py-1 text-xs font-mono text-white/50">
                    {activeItem.duration}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* ── Playlist (horizontal strip below video) ── */}
          <div className="rounded-2xl border border-border/60 bg-zinc-950/80">
            <div className="scrollbar-thin overflow-x-auto px-3 py-3">
              <div className="flex gap-2">
                {safeVideos.map((item, index) => {
                  const isActive = item.id === activeId;
                  const thumbSrc =
                    item.thumbnailSrc ??
                    (isYouTubeUrl(item.src) ? getYouTubeThumbnail(item.src) : null);

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => switchTo(item.id)}
                      className={cn(
                        "group relative w-28 shrink-0 overflow-hidden rounded-lg transition-all sm:w-32",
                        isActive
                          ? "ring-2 ring-primary ring-offset-1 ring-offset-zinc-950"
                          : "ring-1 ring-white/10 hover:ring-white/30",
                      )}
                    >
                      <div className="relative aspect-video w-full">
                        {thumbSrc ? (
                          <Image
                            src={thumbSrc}
                            alt={item.title}
                            fill
                            sizes="128px"
                            className="object-cover"
                          />
                        ) : (
                          <div
                            className="h-full w-full"
                            style={{
                              background: `linear-gradient(135deg, hsl(${(index * 47 + 200) % 360} 40% 20%), hsl(${(index * 47 + 260) % 360} 50% 15%))`,
                            }}
                          />
                        )}

                        {/* Gradient + title */}
                        <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/80 to-transparent px-1.5 pb-1.5 pt-4">
                          <p className="line-clamp-1 text-[10px] font-medium leading-tight text-white">
                            {item.title}
                          </p>
                          {item.duration && (
                            <span className="font-mono text-[9px] text-white/50">
                              {item.duration}
                            </span>
                          )}
                        </div>

                        {/* Play overlay */}
                        {isActive ? (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary">
                              <PlayIcon className="ml-0.5 h-3 w-3 text-primary-foreground" />
                            </div>
                          </div>
                        ) : (
                          <div className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity group-hover:opacity-100">
                            <div className="flex h-6 w-6 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
                              <PlayIcon className="ml-0.5 h-3 w-3 text-white" />
                            </div>
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
