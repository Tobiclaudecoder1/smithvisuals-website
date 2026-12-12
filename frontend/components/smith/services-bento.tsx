"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { cn } from "@/lib/utils";
import type { HomeService } from "@/lib/site/home-content";
import { usePrefersReducedMotion } from "@/components/site/motion";
import { ArrowIcon, LoopVideo, trackPointer, useInView } from "./loop-video";

// ---------------------------------------------------------------------------
// Leistungen als Bento. Desktop: hohe Kachel links (Hochformat passt zu Reels),
// zwei breite rechts; Loop läuft beim Überfahren. Handy: Karten stapeln sich
// beim Scrollen übereinander, die untere tritt dabei leicht zurück.
// ---------------------------------------------------------------------------

export function ServicesBento({ items }: { items: HomeService[] }) {
  const list = items.filter((s) => s && s.title);
  if (list.length === 0) return null;
  return (
    <>
      <ul className="sv-bento mt-16 hidden auto-rows-[clamp(15rem,21vw,19rem)] grid-cols-12 gap-3 md:grid lg:gap-4">
        {list.map((s, i) => (
          <DesktopTile key={s.title} service={s} index={i} tall={i === 0 && list.length > 1} />
        ))}
      </ul>
      <MobileStack items={list} />
    </>
  );
}

function TileBody({ service, large }: { service: HomeService; large?: boolean }) {
  return (
    <span className="absolute inset-x-5 bottom-5 flex items-end justify-between gap-6 lg:inset-x-8 lg:bottom-8">
      <span className="min-w-0 max-w-xl">
        <span className={cn("block font-league uppercase text-sv-paper", large ? "text-[clamp(3rem,5vw,5.5rem)]" : "text-[clamp(2.4rem,3.8vw,4rem)]", "leading-[0.95]")}>
          {service.title}
        </span>
        <span className="mt-3 block max-w-md text-sm leading-relaxed text-sv-paper/70 lg:text-[0.95rem]">{service.text}</span>
      </span>
      <span className="mb-1 flex h-12 w-12 shrink-0 items-center justify-center border border-sv-paper/30 text-sv-paper transition-all duration-500 group-hover:border-sv-red group-hover:bg-sv-red group-focus-visible:border-sv-red group-focus-visible:bg-sv-red">
        <ArrowIcon className="transition-transform duration-500 group-hover:translate-x-0.5" />
      </span>
    </span>
  );
}

function Media({ service, active, sizes }: { service: HomeService; active: boolean; sizes: string }) {
  if (!service.posterSrc) return <span className="absolute inset-0 bg-[#0d0f12]" />;
  if (service.previewSrc) {
    return (
      <LoopVideo
        poster={service.posterSrc}
        preview={service.previewSrc}
        alt=""
        sizes={sizes}
        active={active}
        className="absolute inset-0 h-full w-full"
        imageClassName="duration-[1.4s] group-hover:scale-[1.04]"
      />
    );
  }
  return (
    <Image
      src={service.posterSrc}
      alt=""
      fill
      sizes={sizes}
      className="object-cover transition-transform duration-[1.4s] ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
    />
  );
}

function DesktopTile({ service, index, tall }: { service: HomeService; index: number; tall: boolean }) {
  const [hot, setHot] = useState(false);
  const reduced = usePrefersReducedMotion();
  return (
    <motion.li
      className={cn("relative min-h-0", tall ? "col-span-5 row-span-2" : "col-span-7")}
      initial={reduced ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: index * 0.08 }}
    >
      <Link
        href={service.href || "/leistungen"}
        onPointerMove={trackPointer}
        onPointerEnter={(e) => e.pointerType === "mouse" && setHot(true)}
        onPointerLeave={() => setHot(false)}
        onFocus={() => setHot(true)}
        onBlur={() => setHot(false)}
        className="group relative block h-full overflow-hidden bg-[#0b0c0f] outline-none transition-[opacity,filter] duration-500 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sv-red-bright"
      >
        <span className="absolute inset-0 opacity-60 transition-opacity duration-700 group-hover:opacity-90">
          <Media service={service} active={hot} sizes={tall ? "40vw" : "58vw"} />
        </span>
        <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,7,9,0.1)_0%,rgba(6,7,9,0.25)_40%,rgba(6,7,9,0.92)_100%)]" />
        <span aria-hidden className="sv-spot" />
        <TileBody service={service} large={tall} />
      </Link>
    </motion.li>
  );
}

function MobileStack({ items }: { items: HomeService[] }) {
  const ref = useRef<HTMLUListElement | null>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  return (
    <ul ref={ref} className="mt-12 flex flex-col gap-6 md:hidden">
      {items.map((s, i) => (
        <StackCard key={s.title} service={s} index={i} total={items.length} progress={scrollYProgress} />
      ))}
    </ul>
  );
}

function StackCard({ service, index, total, progress }: { service: HomeService; index: number; total: number; progress: MotionValue<number> }) {
  const reduced = usePrefersReducedMotion();
  const [ref, inView] = useInView<HTMLAnchorElement>(0.6);
  // Jede Karte schrumpft ab dem Moment, in dem die nächste über sie fährt.
  const start = index / total;
  const scale = useTransform(progress, [start, 1], [1, reduced ? 1 : 1 - (total - 1 - index) * 0.06]);
  const dim = useTransform(progress, [start, 1], [0, reduced ? 0 : (total - 1 - index) * 0.22]);

  return (
    <li className="sticky" style={{ top: `calc(5.5rem + ${index * 0.9}rem)` }}>
      <motion.div style={{ scale }} className="origin-top">
        <Link
          ref={ref}
          href={service.href || "/leistungen"}
          className="group relative block h-[min(68svh,34rem)] overflow-hidden bg-[#0b0c0f] shadow-[0_-20px_40px_-20px_rgba(0,0,0,0.9)] outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sv-red-bright"
        >
          <span className="absolute inset-0 opacity-75">
            <Media service={service} active={inView} sizes="100vw" />
          </span>
          <span aria-hidden className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(6,7,9,0.05)_0%,rgba(6,7,9,0.3)_45%,rgba(6,7,9,0.95)_100%)]" />
          <motion.span aria-hidden className="pointer-events-none absolute inset-0 bg-sv-ink" style={{ opacity: dim }} />
          <TileBody service={service} />
        </Link>
      </motion.div>
    </li>
  );
}
