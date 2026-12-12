"use client";

import { usePrefersReducedMotion } from "@/components/site/motion";
import { AnimatePresence, motion, useScroll, useSpring, useTransform, type PanInfo } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { LG_UP, useMediaQuery } from "./use-media";

/**
 * „Am Set"-Galerie.
 * - Desktop: Filmstreifen. Die Sektion pinnt, vertikales Scrollen schiebt die
 *   Bilder seitwärts durchs Bild; ein roter Balken zeigt, wie weit der Streifen ist.
 * - Mobil: Bilderstapel wie Abzüge auf dem Tisch. Oberstes Bild wegwischen
 *   (oder Pfeile/Tasten), es wandert nach hinten.
 * Reduzierte Bewegung: Desktop als einfache horizontale Scroll-Leiste.
 */
export function SetGallery({ images, href }: { images: string[]; href: string }) {
  const lg = useMediaQuery(LG_UP, true);
  if (!images.length) return null;
  return lg ? <FilmStrip images={images} href={href} /> : <PhotoStack images={images} />;
}

function FilmStrip({ images, href }: { images: string[]; href: string }) {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const [travel, setTravel] = useState(0);

  // Weg des Streifens = Breite des Tracks minus Viewport. Nur bei Resize messen.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const measure = () => setTravel(Math.max(0, track.scrollWidth - window.innerWidth));
    const ro = new ResizeObserver(measure);
    ro.observe(track);
    window.addEventListener("resize", measure);
    measure();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.35 });
  const x = useTransform(smooth, [0, 1], [0, -travel]);

  const frames = images.map((src, i) => (
    <a
      key={`${src}-${i}`}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Am Set, Bild ${i + 1} von ${images.length}, auf Instagram ansehen`}
      className={cn(
        "group relative block h-full shrink-0 overflow-hidden bg-sv-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright",
        i % 2 === 1 ? "translate-y-10" : "-translate-y-6",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- Seitenverhältnis kommt aus dem Bild selbst */}
      <img
        src={src}
        alt=""
        loading="lazy"
        draggable={false}
        className="h-full w-auto max-w-none grayscale-[35%] transition-[transform,filter] duration-[1.2s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04] group-hover:grayscale-0"
      />
    </a>
  ));

  if (reduced) {
    return (
      <div ref={sectionRef} className="relative mt-14 overflow-x-auto pb-6" data-lenis-prevent-horizontal>
        <div ref={trackRef} className="flex h-[60vh] w-max gap-5 px-12 py-10">{frames}</div>
      </div>
    );
  }

  return (
    <div ref={sectionRef} className="relative mt-6" style={{ height: `calc(100vh + ${travel}px)` }}>
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        <motion.div ref={trackRef} className="flex h-[62vh] w-max gap-6 px-12 will-change-transform" style={{ x }}>
          {frames}
        </motion.div>
        <div aria-hidden className="mx-12 mt-14 h-px bg-sv-line">
          <motion.div className="h-px origin-left bg-sv-red-bright" style={{ scaleX: smooth }} />
        </div>
      </div>
    </div>
  );
}

function PhotoStack({ images }: { images: string[] }) {
  const [top, setTop] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const reduced = usePrefersReducedMotion();
  const n = images.length;
  const go = (step: 1 | -1) => {
    setDir(step);
    setTop((t) => (t + step + n) % n);
  };

  const onDragEnd = (_: unknown, info: PanInfo) => {
    const swipe = Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 500;
    if (swipe) go(info.offset.x < 0 ? 1 : -1);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    }
  };

  // Sichtbar: oberstes Bild plus zwei darunter, leicht verdreht wie lose Abzüge.
  const visible = [0, 1, 2].slice(0, Math.min(3, n)).map((depth) => ({ depth, index: (top + depth) % n }));
  const tilt = [0, -5, 4];
  // Vorwärts: oberstes Bild fliegt links raus, neues kommt von hinten.
  // Rückwärts: das Bild kommt von links zurück auf den Stapel, das hinterste verschwindet.
  const variants = {
    enter: (d: 1 | -1) => (d === 1 ? { opacity: 0, scale: 0.85, rotate: tilt[2], y: 40 } : { opacity: 0, x: -320, rotate: -14 }),
    exit: (d: 1 | -1) =>
      d === 1
        ? { x: -320, rotate: -14, opacity: 0, transition: { duration: 0.35, ease: [0.4, 0, 1, 1] as const } }
        : { opacity: 0, scale: 0.85, y: 40, transition: { duration: 0.25 } },
  };

  return (
    <div className="mt-12">
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Am Set, Bilderstapel"
        tabIndex={0}
        onKeyDown={onKey}
        className="relative mx-auto aspect-[4/5] w-[78%] max-w-sm touch-pan-y focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-sv-red-bright"
      >
        <AnimatePresence initial={false} custom={dir}>
          {visible
            .slice()
            .reverse()
            .map(({ depth, index }) => (
              <motion.div
                key={index}
                role="group"
                aria-roledescription="slide"
                aria-label={`Bild ${index + 1} von ${n}`}
                aria-hidden={depth > 0 ? true : undefined}
                className={cn("absolute inset-0 overflow-hidden border-[6px] border-sv-paper bg-sv-paper shadow-[0_24px_50px_-12px_rgba(0,0,0,0.75)]", depth === 0 && "cursor-grab active:cursor-grabbing")}
                style={{ zIndex: 10 - depth }}
                custom={dir}
                variants={variants}
                initial={reduced ? false : "enter"}
                animate={{ opacity: 1, scale: 1 - depth * 0.05, rotate: tilt[depth], y: depth * 14, x: 0 }}
                exit={reduced ? { opacity: 0 } : "exit"}
                transition={{ type: "spring", stiffness: 260, damping: 28 }}
                drag={depth === 0 ? "x" : false}
                dragSnapToOrigin
                dragElastic={0.6}
                onDragEnd={depth === 0 ? onDragEnd : undefined}
                whileDrag={{ scale: 1.02 }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- Seitenverhältnis kommt aus dem Bild selbst */}
                <img src={images[index]} alt="" draggable={false} loading={depth === 0 ? "eager" : "lazy"} className="pointer-events-none h-full w-full select-none object-cover" />
              </motion.div>
            ))}
        </AnimatePresence>
      </div>

      <div className="mt-10 flex items-center justify-center gap-6">
        <StackButton label="Vorheriges Bild" onClick={() => go(-1)} flip />
        <p className="min-w-16 text-center text-xs font-semibold uppercase tracking-[0.2em] text-sv-dim" aria-live="polite">
          {top + 1} / {n}
        </p>
        <StackButton label="Nächstes Bild" onClick={() => go(1)} />
      </div>
    </div>
  );
}

function StackButton({ label, onClick, flip }: { label: string; onClick: () => void; flip?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="grid h-12 w-12 place-items-center border border-sv-paper/25 text-sv-paper transition-colors duration-200 hover:border-sv-paper active:bg-sv-paper active:text-sv-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright"
    >
      <svg viewBox="0 0 20 20" className={cn("h-4 w-4", flip && "rotate-180")} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
        <path d="M4 10h12M11 5l5 5-5 5" />
      </svg>
    </button>
  );
}
