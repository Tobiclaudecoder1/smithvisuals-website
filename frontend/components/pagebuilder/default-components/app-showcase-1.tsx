"use client";

import { Button } from "@/components/ui/button";
import { Check, ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import SmartLink from "@/components/ui/smart-link";
import {
  useRef,
  useState,
  useSyncExternalStore,
  type TouchEvent,
} from "react";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";

// Number of mock-up columns the viewport can show, read as an external store so
// it stays in sync with window resizes without a setState-in-effect. The server
// snapshot is 1 (matches the SSR markup / initial state).
function subscribeViewport(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

function getViewportColumns(): number {
  if (window.innerWidth >= 1024) return 3;
  if (window.innerWidth >= 768) return 2;
  return 1;
}

function useViewportColumns(): number {
  return useSyncExternalStore(subscribeViewport, getViewportColumns, () => 1);
}

export type AppShowcase1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  appName?: string;
  usePhoneFrame?: boolean;
  features?: string[];
  ctaLabel?: string;
  ctaHref?: string;
  mockImages?: string[];
};

const DEFAULT_MOCK_IMAGES: string[] = [];

function resolveMockImages(input: string[] | undefined) {
  const cleaned = (input ?? []).filter((value) => value.trim().length > 0);
  return cleaned.length >= 3 ? cleaned : DEFAULT_MOCK_IMAGES;
}

export default function AppShowcase1({
  label,
  title,
  subtitle,
  appName,
  usePhoneFrame = false,
  features,
  ctaLabel,
  ctaHref,
  mockImages,
}: AppShowcase1Props) {
  const resolvedMockImages = resolveMockImages(mockImages);
  const [rawActiveIndex, setActiveIndex] = useState(0);
  const viewportColumns = useViewportColumns();
  const visibleCount = usePhoneFrame ? 1 : viewportColumns;
  const swipeStartX = useRef<number | null>(null);
  const isDesktopFan = !usePhoneFrame && visibleCount === 3 && resolvedMockImages.length >= 3;
  const maxIndex = Math.max(resolvedMockImages.length - visibleCount, 0);
  // Clamp the stored index to the current bounds during render instead of
  // correcting it from an effect when the viewport / image count changes.
  const upperBound = isDesktopFan
    ? Math.max(resolvedMockImages.length - 1, 0)
    : maxIndex;
  const activeIndex = Math.min(rawActiveIndex, upperBound);
  const prevIndex =
    (activeIndex - 1 + resolvedMockImages.length) % resolvedMockImages.length;
  const nextIndex = (activeIndex + 1) % resolvedMockImages.length;
  const pageCount = maxIndex + 1;
  const dotCount = isDesktopFan ? resolvedMockImages.length : pageCount;

  const goToPrevious = () => {
    if (isDesktopFan) {
      setActiveIndex(
        (activeIndex - 1 + resolvedMockImages.length) % resolvedMockImages.length,
      );
      return;
    }

    setActiveIndex(Math.max(activeIndex - 1, 0));
  };

  const goToNext = () => {
    if (isDesktopFan) {
      setActiveIndex((activeIndex + 1) % resolvedMockImages.length);
      return;
    }

    setActiveIndex(Math.min(activeIndex + 1, maxIndex));
  };

  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    swipeStartX.current = event.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    if (swipeStartX.current === null) return;

    const endX = event.changedTouches[0]?.clientX ?? swipeStartX.current;
    const deltaX = swipeStartX.current - endX;
    swipeStartX.current = null;

    if (Math.abs(deltaX) < 40) return;
    if (deltaX > 0) goToNext();
    if (deltaX < 0) goToPrevious();
  };

  return (
    <InViewLift delayMs={60}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto grid w-full max-w-6xl gap-8 overflow-hidden rounded-4xl border border-border bg-card p-5 shadow-sm md:grid-cols-[0.95fr_1.05fr] md:p-8">
          <InViewLift delayMs={100}>
            <article className="space-y-5">
              {label ? (
                <div className="inline-flex rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
                  {label}
                </div>
              ) : null}
              {title ? (
                <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">
                  {title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="max-w-xl text-sm leading-7 text-muted-foreground md:text-base">
                  {subtitle}
                </p>
              ) : null}

              <ul className="space-y-3">
                {(Array.isArray(features) ? features : []).map((feature, index) => (
                  <li key={feature}>
                    <InViewLift delayMs={140 + index * 60}>
                      <div className="flex items-start gap-3 rounded-2xl border border-white/8 bg-black/20 px-4 py-3 text-sm text-foreground/90">
                        <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                        <span>{feature}</span>
                      </div>
                    </InViewLift>
                  </li>
                ))}
              </ul>

              {ctaLabel?.trim() && ctaHref?.trim() ? (
                <InViewLift delayMs={380}>
                  <Button asChild className="rounded-full px-6">
                    <SmartLink href={ctaHref}>{ctaLabel}</SmartLink>
                  </Button>
                </InViewLift>
              ) : null}
            </article>
          </InViewLift>

          <InViewLift delayMs={180}>
            <article className="relative min-h-[420px] md:min-h-[480px]">
              <div className="absolute inset-0 -z-10 rounded-3xl bg-[radial-gradient(circle_at_25%_20%,hsl(var(--primary)/0.18),transparent_38%),radial-gradient(circle_at_80%_80%,hsl(var(--accent)/0.22),transparent_36%)]" />

              <div
                className={
                  usePhoneFrame
                    ? "absolute left-1/2 top-1/2 h-[400px] w-[225px] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[2.2rem] border border-border bg-background shadow-xl md:h-[450px] md:w-[255px]"
                    : isDesktopFan
                      ? "absolute inset-0 overflow-visible"
                      : "absolute inset-0 overflow-hidden rounded-[1.7rem] border border-border bg-background shadow-xl"
                }
              >
                {usePhoneFrame && appName ? (
                  <div className="flex h-14 items-center justify-between border-b border-border/80 px-4">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{appName}</p>
                    <span className="rounded-full border border-border px-2 py-0.5 text-[10px] text-muted-foreground">
                      Live
                    </span>
                  </div>
                ) : null}
                <div className={`relative w-full ${usePhoneFrame ? "h-[calc(100%-3.5rem)]" : "h-full"}`}>
                  {isDesktopFan ? (
                    <div className="hidden h-full w-full lg:block">
                      <div className="absolute left-1/2 top-1/2 h-[450px] w-[255px] -translate-x-1/2 -translate-y-1/2">
                        <div className="absolute left-[-175px] top-2 h-[410px] w-[230px] rotate-[-14deg] overflow-hidden rounded-[2.2rem] border border-border bg-background shadow-xl opacity-85">
                          <Image
                            src={resolvedMockImages[prevIndex]}
                            alt={`App mockup ${prevIndex + 1}`}
                            fill
                            sizes="230px"
                            className="object-contain object-top"
                          />
                        </div>
                        <div className="absolute left-1/2 top-0 z-20 h-[450px] w-[255px] -translate-x-1/2 overflow-hidden rounded-[2.2rem] border border-border bg-background shadow-xl">
                          <Image
                            src={resolvedMockImages[activeIndex]}
                            alt={`App mockup ${activeIndex + 1}`}
                            fill
                            sizes="255px"
                            className="object-contain object-top"
                          />
                        </div>
                        <div className="absolute right-[-175px] top-2 h-[410px] w-[230px] rotate-14 overflow-hidden rounded-[2.2rem] border border-border bg-background shadow-xl opacity-85">
                          <Image
                            src={resolvedMockImages[nextIndex]}
                            alt={`App mockup ${nextIndex + 1}`}
                            fill
                            sizes="230px"
                            className="object-contain object-top"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="relative h-full w-full overflow-hidden"
                      onTouchStart={handleTouchStart}
                      onTouchEnd={handleTouchEnd}
                    >
                      <div
                        className="flex h-full w-full transition-transform duration-300 ease-out"
                        style={{
                          transform: usePhoneFrame
                            ? `translateX(-${activeIndex * 100}%)`
                            : `translateX(-${activeIndex * (100 / visibleCount)}%)`,
                        }}
                      >
                        {resolvedMockImages.map((image, index) => (
                          <div
                            key={`${image}-${index}`}
                            className={`relative h-full shrink-0 ${
                              usePhoneFrame ? "w-full" : "w-full md:w-1/2 lg:w-1/3"
                            }`}
                          >
                            <Image
                              src={image}
                              alt={`App mockup ${index + 1}`}
                              fill
                              sizes={
                                usePhoneFrame
                                  ? "260px"
                                  : "(min-width:1024px) 33vw, (min-width:768px) 50vw, 100vw"
                              }
                              className="object-contain object-top"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="pointer-events-none absolute inset-x-0 bottom-3 z-10 flex items-center justify-center gap-2">
                    {Array.from({ length: dotCount }).map((_, index) => (
                      <button
                        key={`dot-${index}`}
                        type="button"
                        onClick={() => setActiveIndex(index)}
                        className={`pointer-events-auto h-2 rounded-full transition-all ${
                          index === activeIndex ? "w-5 bg-primary" : "w-2 bg-foreground/30"
                        }`}
                        aria-label={`Mockup ${index + 1} anzeigen`}
                      />
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={goToPrevious}
                    disabled={!isDesktopFan && activeIndex === 0}
                    className="absolute left-2 top-1/2 z-10 -translate-y-1/2 rounded-full border border-border/70 bg-background/90 p-1.5 text-foreground shadow-sm transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
                    aria-label="Vorheriges Mockup"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={goToNext}
                    disabled={!isDesktopFan && activeIndex === maxIndex}
                    className="absolute right-2 top-1/2 z-10 -translate-y-1/2 rounded-full border border-border/70 bg-background/90 p-1.5 text-foreground shadow-sm transition-opacity disabled:cursor-not-allowed disabled:opacity-35"
                    aria-label="Nächstes Mockup"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          </InViewLift>
        </div>
      </section>
    </InViewLift>
  );
}
