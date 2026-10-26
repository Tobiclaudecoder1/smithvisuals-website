"use client";

import Image from "next/image";
import SmartLink from "@/components/ui/smart-link";
import { Button } from "@/components/ui/button";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import { useCallback, useEffect, useRef, useState } from "react";

export type InstagramGridImage = {
  id: string;
  src: string;
  alt: string;
  caption?: string;
};

export type InstagramGrid1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  handle?: string;
  profileHref?: string;
  images?: InstagramGridImage[];
  ctaLabel?: string;
  ctaHref?: string;
  /** Auto-scroll interval in ms (0 = disabled). Default 5000 */
  autoScrollInterval?: number;
};

export const DEFAULT_INSTAGRAM_GRID_IMAGES: InstagramGridImage[] = [];

export default function InstagramGrid1({
  label,
  title,
  subtitle,
  handle,
  profileHref,
  images = DEFAULT_INSTAGRAM_GRID_IMAGES,
  ctaLabel,
  ctaHref,
  autoScrollInterval = 5000,
}: InstagramGrid1Props) {
  const [api, setApi] = useState<CarouselApi>();
  const [isPaused, setIsPaused] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const clearAutoScroll = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (!api || autoScrollInterval <= 0 || isPaused) {
      clearAutoScroll();
      return;
    }

    intervalRef.current = setInterval(() => {
      if (api.canScrollNext()) {
        api.scrollNext();
      } else {
        api.scrollTo(0);
      }
    }, autoScrollInterval);

    return clearAutoScroll;
  }, [api, autoScrollInterval, isPaused, clearAutoScroll]);

  if (images.length === 0) {
    return null;
  }

  return (
    <InViewLift delayMs={80}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto w-full max-w-6xl">
          <InViewLift delayMs={120}>
            <article className="overflow-hidden rounded-3xl border border-border bg-card/70 p-5 shadow-sm md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  {label ? <p className="text-xs uppercase tracking-[0.24em] text-primary">{label}</p> : null}
                  {title ? (
                    <h2 className="mt-2 max-w-3xl text-balance text-3xl font-semibold tracking-tight md:text-5xl">
                      {title}
                    </h2>
                  ) : null}
                  {subtitle ? <p className="mt-2 text-sm text-muted-foreground md:text-base">{subtitle}</p> : null}
                </div>
                {handle && profileHref ? (
                  <a
                    href={profileHref}
                    target="_blank"
                    rel="noreferrer"
                    className="shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground"
                  >
                    {handle}
                  </a>
                ) : null}
              </div>

              <div
                className="mt-6"
                onMouseEnter={() => setIsPaused(true)}
                onMouseLeave={() => setIsPaused(false)}
                onTouchStart={() => setIsPaused(true)}
                onTouchEnd={() => setIsPaused(false)}
              >
                <Carousel
                  setApi={setApi}
                  opts={{ align: "start", loop: images.length > 3 }}
                  className="relative"
                >
                  <CarouselContent className="-ml-3">
                    {images.map((image, index) => (
                      <CarouselItem key={`${image.id}-${index}`} className="basis-full pl-3 sm:basis-1/2 lg:basis-1/3">
                        <figure className="group overflow-hidden rounded-2xl border border-border bg-background/70">
                          <div className="relative aspect-3/4">
                            <Image
                              src={image.src}
                              alt={image.alt}
                              fill
                              sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                              priority={index < 3}
                              loading={index < 3 ? undefined : "eager"}
                              placeholder="blur"
                              blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAFCAYAAABirU3bAAAACXBIWXMAAAsTAAALEwEAmpwYAAAAHElEQVQI12NgYGCo//+fgYEBAAh4A/tHR3bJAAAAAElFTkSuQmCC"
                              className="object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/60 via-black/0 to-black/0" />
                            {image.caption ? (
                              <span className="absolute bottom-3 left-3 rounded-full border border-white/20 bg-black/45 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur">
                                {image.caption}
                              </span>
                            ) : null}
                          </div>
                        </figure>
                      </CarouselItem>
                    ))}
                  </CarouselContent>
                  {images.length > 3 ? (
                    <>
                      <CarouselPrevious className="left-2 border-border/70 bg-background/90 backdrop-blur" />
                      <CarouselNext className="right-2 border-border/70 bg-background/90 backdrop-blur" />
                    </>
                  ) : null}
                </Carousel>
              </div>

              {ctaLabel && ctaHref ? (
                <div className="mt-6">
                  <Button asChild variant="outline">
                    <SmartLink href={ctaHref} target="_blank" rel="noreferrer">
                      {ctaLabel}
                    </SmartLink>
                  </Button>
                </div>
              ) : null}
            </article>
          </InViewLift>
        </div>
      </section>
    </InViewLift>
  );
}
