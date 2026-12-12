"use client";

import Image from "next/image";
import { useRef } from "react";
import { motion, useAnimationFrame, useMotionValue, useScroll, useSpring, useTransform, useVelocity } from "motion/react";
import type { ClientLogo } from "@/lib/site/home-content";
import { usePrefersReducedMotion } from "@/components/site/motion";

// ---------------------------------------------------------------------------
// Logo-Laufband, das auf das Scrollen reagiert: im Ruhezustand gemächlich,
// beim schnellen Scrollen zieht es an und kehrt mit der Scrollrichtung um.
// Pausiert unter der Maus. Bei reduzierter Bewegung: ruhige, umbrechende Reihe.
// ---------------------------------------------------------------------------

const wrap = (min: number, max: number, v: number) => {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
};

export function ClientMarquee({ clients }: { clients: ClientLogo[] }) {
  const reduced = usePrefersReducedMotion();
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 300 });
  const boost = useTransform(smooth, [-2000, 0, 2000], [-5, 0, 5], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);
  const dir = useRef(1);
  const paused = useRef(false);

  useAnimationFrame((_, delta) => {
    if (reduced || paused.current) return;
    const b = boost.get();
    if (b < -0.05) dir.current = -1;
    else if (b > 0.05) dir.current = 1;
    // 1,1 % der Bandbreite pro Sekunde, plus Schub aus der Scrollgeschwindigkeit.
    const move = dir.current * 1.1 * (delta / 1000) * (1 + Math.abs(b));
    baseX.set(baseX.get() - move);
  });

  if (reduced) {
    return (
      <ul className="mx-auto mt-10 flex max-w-[90rem] flex-wrap items-center justify-center gap-x-12 gap-y-8 px-5">
        {clients.map((logo) => (
          <li key={logo.name} className="opacity-60">
            <Logo logo={logo} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div
      className="relative mt-10 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]"
      onPointerEnter={(e) => e.pointerType === "mouse" && (paused.current = true)}
      onPointerLeave={() => (paused.current = false)}
    >
      <motion.ul className="flex w-max items-center will-change-transform" style={{ x }}>
        {[...clients, ...clients].map((logo, i) => {
          const dup = i >= clients.length;
          return (
            <li key={`${logo.name}-${i}`} aria-hidden={dup} className="px-8 opacity-45 transition-opacity duration-300 hover:opacity-100 sm:px-12">
              <Logo logo={logo} hidden={dup} />
            </li>
          );
        })}
      </motion.ul>
    </div>
  );
}

function Logo({ logo, hidden }: { logo: ClientLogo; hidden?: boolean }) {
  const img = (
    <span className="relative block h-12 w-36 sm:h-14 sm:w-44">
      <Image src={logo.logo} alt={hidden ? "" : logo.name} fill sizes="176px" className="object-contain brightness-0 invert" />
    </span>
  );
  return logo.href ? (
    <a
      href={logo.href}
      target="_blank"
      rel="noopener noreferrer"
      tabIndex={hidden ? -1 : undefined}
      className="block outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright"
    >
      {img}
    </a>
  ) : (
    img
  );
}
