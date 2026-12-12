"use client";

import useEmblaCarousel from "embla-carousel-react";
import { useCallback, useEffect, useState } from "react";
import type { Package } from "@/lib/site/leistungen-content";
import { cn } from "@/lib/utils";
import { ButtonLink } from "../ui";
import { Spotlight } from "./spotlight";

/**
 * Content-Pakete.
 * - Mobil: Coverflow — die aktive Karte steht frontal, die Nachbarn drehen
 *   sich perspektivisch weg. Darüber Paket-Reiter zum direkten Springen,
 *   Pfeiltasten wechseln, Start ist das empfohlene Paket.
 * - Desktop: drei Spalten; die Karte unter der Maus (oder im Tastaturfokus)
 *   tritt vor, die anderen zurück — so liest man ein Paket gegen die anderen.
 */
export function PackageDeck({ items, ctaLabel }: { items: Package[]; ctaLabel: string }) {
  const start = Math.max(0, items.findIndex((p) => p.highlighted));
  const [viewportRef, api] = useEmblaCarousel({
    align: "center",
    startIndex: start,
    containScroll: false,
    breakpoints: { "(min-width: 1024px)": { active: false } },
  });
  const [selected, setSelected] = useState(start);

  // Coverflow-Tween: direkt am DOM, ohne React-Render pro Frame.
  const tween = useCallback(() => {
    if (!api) return;
    const slides = api.slideNodes();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    const snaps = api.scrollSnapList();
    const progress = api.scrollProgress();
    const span = Math.max(snaps.length - 1, 1);
    slides.forEach((slide, i) => {
      const inner = slide.firstElementChild as HTMLElement | null;
      if (!inner) return;
      if (desktop || reduced) {
        inner.style.transform = "";
        inner.style.opacity = "";
        return;
      }
      const d = Math.max(-1.5, Math.min(1.5, (snaps[i] - progress) * span));
      const a = Math.abs(d);
      inner.style.transform = `perspective(1100px) rotateY(${d * -24}deg) scale(${1 - a * 0.1})`;
      inner.style.opacity = String(1 - a * 0.45);
    });
  }, [api]);

  useEffect(() => {
    if (!api) return;
    const onSelect = () => setSelected(api.selectedScrollSnap());
    tween();
    api.on("scroll", tween).on("reInit", tween).on("select", onSelect);
    return () => {
      api.off("scroll", tween).off("reInit", tween).off("select", onSelect);
    };
  }, [api, tween]);

  const onKey = (e: React.KeyboardEvent) => {
    if (!api) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      api.scrollNext();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      api.scrollPrev();
    }
  };

  return (
    <div className="mt-14 lg:mt-16">
      {/* Reiter nur mobil — auf dem Desktop stehen alle Pakete nebeneinander. */}
      <div className="mb-6 flex justify-center gap-1 lg:hidden" role="group" aria-label="Paket wählen">
        {items.map((p, i) => (
          <button
            key={p.name}
            type="button"
            onClick={() => api?.scrollTo(i)}
            aria-current={selected === i ? "true" : undefined}
            className={cn(
              "min-h-11 px-4 font-league text-2xl uppercase transition-colors duration-200",
              selected === i ? "bg-sv-paper text-sv-ink" : "text-sv-paper/55 hover:text-sv-paper",
            )}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div
        ref={viewportRef}
        role="region"
        aria-roledescription="carousel"
        aria-label="Content-Pakete"
        tabIndex={0}
        onKeyDown={onKey}
        className="-mx-5 overflow-hidden px-5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright sm:-mx-8 sm:px-8 lg:mx-0 lg:overflow-visible lg:px-0 lg:focus-visible:outline-none"
      >
        <ul className="group/pk flex touch-pan-y lg:grid lg:grid-cols-3 lg:gap-6 lg:!transform-none">
          {items.map((p, i) => (
            <li
              key={p.name}
              role="group"
              aria-roledescription="slide"
              aria-label={`${p.name}, ${i + 1} von ${items.length}`}
              className="flex min-w-0 shrink-0 grow-0 basis-[86%] px-2 sm:basis-[60%] lg:basis-auto lg:px-0"
            >
              <Spotlight
                className={cn(
                  "relative flex w-full flex-col border p-7 will-change-transform sm:p-10",
                  "lg:transition-[opacity,transform,border-color] lg:duration-500 lg:ease-[cubic-bezier(.16,1,.3,1)]",
                  "lg:group-hover/pk:opacity-50 lg:hover:!opacity-100 lg:hover:-translate-y-2 lg:focus-within:!opacity-100 lg:focus-within:-translate-y-2",
                  p.highlighted
                    ? "border-sv-red bg-[linear-gradient(180deg,rgba(161,25,25,0.18),rgba(6,7,9,1)_65%)]"
                    : "border-sv-line bg-sv-ink lg:hover:border-sv-paper/30",
                )}
              >
                {p.highlighted ? (
                  <span className="absolute -top-3 left-7 bg-sv-red px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-white sm:left-10">
                    Empfehlung
                  </span>
                ) : null}
                <h3 className="text-7xl text-sv-paper">{p.name}</h3>
                <p className="mt-3 text-sm uppercase tracking-[0.16em] text-sv-dim">{p.claim}</p>
                <ul className="mt-8 flex-1 space-y-4 border-t border-sv-line pt-8">
                  {(p.features ?? []).map((f) => (
                    <li key={f} className="flex gap-3 text-sm leading-relaxed text-sv-paper/85">
                      <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-sv-red-bright" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                        <path d="M4 10.5l4 4 8-9" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                {p.photoAddon ? <p className="mt-8 border-t border-sv-line pt-6 text-xs leading-relaxed text-sv-dim">{p.photoAddon}</p> : null}
                <div className="mt-8">
                  <ButtonLink
                    href={`/kontakt?paket=${encodeURIComponent(p.name)}`}
                    variant={p.highlighted ? "solid" : "outline"}
                    className="w-full justify-between"
                  >
                    {ctaLabel} · {p.name}
                  </ButtonLink>
                </div>
              </Spotlight>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
