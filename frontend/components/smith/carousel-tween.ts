"use client";

import { useEffect } from "react";
import type { UseEmblaCarouselType } from "embla-carousel-react";

type EmblaCarouselType = NonNullable<UseEmblaCarouselType[1]>;

// ---------------------------------------------------------------------------
// Tiefenschärfe fürs Karussell: Je weiter ein Slide von der Mitte entfernt ist,
// desto kleiner, dunkler und unschärfer wird er — wie ein Fokuszug über einen
// Filmstreifen. Schreibt direkt ins Style-Attribut der [data-tween]-Knoten
// (kein React-Render pro Scroll-Frame). Bei reduzierter Bewegung: nur Deckkraft.
// ---------------------------------------------------------------------------

type TweenOptions = {
  reduced: boolean;
  /** Maximaler Verlust an Größe, 0 … 1. */
  scale?: number;
  /** Maximale Unschärfe in px. */
  blur?: number;
  /** Minimale Deckkraft. */
  opacity?: number;
  /** Leichte Drehung um die Y-Achse in Grad (Coverflow). */
  rotate?: number;
};

export function useEmblaTween(api: EmblaCarouselType | undefined, opts: TweenOptions) {
  const { reduced, scale = 0.14, blur = 3, opacity = 0.5, rotate = 0 } = opts;

  useEffect(() => {
    if (!api) return;
    const nodes = api.slideNodes().map((s) => s.querySelector<HTMLElement>("[data-tween]") ?? s);

    const apply = () => {
      const progress = api.scrollProgress();
      const snaps = api.scrollSnapList();
      const engine = api.internalEngine();
      snaps.forEach((snap, i) => {
        let diff = snap - progress;
        // Bei Endlos-Schleife die nächstgelegene Kopie des Slides nehmen.
        if (engine.options.loop) {
          engine.slideLooper.loopPoints.forEach((lp) => {
            const target = lp.target();
            if (lp.index === i && target !== 0) {
              const sign = Math.sign(target);
              if (sign === -1) diff = snap - (1 + progress);
              if (sign === 1) diff = snap + (1 - progress);
            }
          });
        }
        // Abstand in „Slides“ normieren.
        const step = snaps.length > 1 ? Math.abs(snaps[1] - snaps[0]) : 1;
        const d = Math.min(Math.abs(diff) / (step || 1), 1.5);
        const t = Math.min(d, 1);
        const el = nodes[i];
        if (!el) return;
        el.style.opacity = String(1 - (1 - opacity) * t);
        if (reduced) {
          el.style.transform = "";
          el.style.filter = "";
          return;
        }
        const s = 1 - scale * t;
        const r = rotate ? Math.sign(diff) * rotate * t : 0;
        el.style.transform = `perspective(900px) rotateY(${r}deg) scale(${s})`;
        el.style.filter = blur ? `blur(${(blur * t).toFixed(2)}px)` : "";
      });
    };

    apply();
    api.on("scroll", apply).on("reInit", apply).on("slideFocus", apply);
    return () => {
      api.off("scroll", apply).off("reInit", apply).off("slideFocus", apply);
    };
  }, [api, reduced, scale, blur, opacity, rotate]);
}
