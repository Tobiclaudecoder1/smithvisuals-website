"use client";

import Image from "next/image";
import { cn } from "@/lib/utils";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export type Hero1BackgroundMediaType = "auto" | "video" | "image";

type Hero1VideoBackgroundProps = {
  src?: string;
  type?: Hero1BackgroundMediaType;
  alt?: string;
  posterSrc?: string;
  objectPosition?: string;
};

const VIDEO_EXTENSIONS = [".mp4", ".webm", ".mov", ".m4v", ".ogv"];

const emptySubscribe = () => () => {};

// True on the client when IntersectionObserver is unavailable, so we load the
// media eagerly. Returns false during SSR/first render to match the server.
function getObserverUnsupported() {
  return (
    typeof window !== "undefined" && typeof IntersectionObserver === "undefined"
  );
}

function inferMediaType(
  src: string,
  type: Hero1BackgroundMediaType,
): Exclude<Hero1BackgroundMediaType, "auto"> {
  if (type !== "auto") return type;

  const pathname = src.split("?")[0]?.toLowerCase() ?? "";
  return VIDEO_EXTENSIONS.some((extension) => pathname.endsWith(extension))
    ? "video"
    : "image";
}

function inferVideoMimeType(src: string) {
  const pathname = src.split("?")[0]?.toLowerCase() ?? "";

  if (pathname.endsWith(".webm")) return "video/webm";
  if (pathname.endsWith(".mov")) return "video/quicktime";
  if (pathname.endsWith(".ogv")) return "video/ogg";
  return "video/mp4";
}

export default function Hero1VideoBackground({
  src,
  type = "auto",
  alt = "Hero background",
  posterSrc,
  objectPosition = "center center",
}: Hero1VideoBackgroundProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Resolved synchronously on the client; when IntersectionObserver is missing
  // we load eagerly without a setState in the effect body.
  const observerUnsupported = useSyncExternalStore(
    emptySubscribe,
    getObserverUnsupported,
    () => false,
  );
  const shouldLoad = inView || observerUnsupported;

  useEffect(() => {
    if (!src) return;
    if (observerUnsupported) return;
    const node = rootRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const isVisible = entries.some((entry) => entry.isIntersecting);
        if (isVisible) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "220px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [src, observerUnsupported]);

  if (!src) return null;
  const mediaType = inferMediaType(src, type);
  const effectivePosterSrc = posterSrc || (mediaType === "image" ? src : undefined);

  return (
    <div ref={rootRef} className="pointer-events-none absolute inset-0">
      <div
        className={cn(
          "absolute inset-0 bg-[#05070d] transition-opacity duration-700",
          isLoaded ? "opacity-0" : "opacity-100",
        )}
      />

      {shouldLoad ? (
        mediaType === "video" ? (
          <video
            className={cn(
              "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
              isLoaded ? "opacity-100" : "opacity-0",
            )}
            style={{ objectPosition }}
            autoPlay
            loop
            muted
            playsInline
            preload="none"
            poster={effectivePosterSrc}
            onLoadedData={() => setIsLoaded(true)}
          >
            <source src={src} type={inferVideoMimeType(src)} />
          </video>
        ) : (
          <Image
            src={src}
            alt={alt}
            fill
            sizes="100vw"
            className={cn(
              "absolute inset-0 h-full w-full object-cover transition-opacity duration-700",
              isLoaded ? "opacity-100" : "opacity-0",
            )}
            style={{ objectPosition }}
            onLoad={() => setIsLoaded(true)}
            priority={false}
          />
        )
      ) : null}
    </div>
  );
}
