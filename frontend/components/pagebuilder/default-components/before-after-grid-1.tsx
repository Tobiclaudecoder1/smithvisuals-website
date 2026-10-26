"use client";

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
import SmartLink from "@/components/ui/smart-link";
import { useEffect, useState } from "react";
import BeforeAfter1 from "./before-after-1";

export type BeforeAfterGridItem = {
  id: string;
  title: string;
  subtitle?: string;
  beforeImageSrc: string;
  afterImageSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  /** List of metric items displayed vertically */
  beforeMetrics?: string[];
  /** List of metric items displayed vertically */
  afterMetrics?: string[];
  feedbackLabel?: string;
  /** HTML string */
  feedbackText?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

type BeforeAfterGrid1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  items?: BeforeAfterGridItem[];
  imageFit?: "contain-top" | "contain" | "cover";
};

export default function BeforeAfterGrid1({
  label,
  title,
  subtitle,
  items = [],
  imageFit = "contain-top",
}: BeforeAfterGrid1Props) {
  const [api, setApi] = useState<CarouselApi>();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [snapCount, setSnapCount] = useState(0);

  useEffect(() => {
    if (!api) return;

    const onSelect = () => {
      setSelectedIndex(api.selectedScrollSnap());
      setSnapCount(api.scrollSnapList().length);
    };

    onSelect();
    api.on("select", onSelect);
    api.on("reInit", onSelect);

    return () => {
      api.off("select", onSelect);
      api.off("reInit", onSelect);
    };
  }, [api]);

  if (items.length === 0) {
    return null;
  }

  const renderCard = (item: BeforeAfterGridItem) => (
    <div style={{ transition: "transform 260ms ease" }}>
      <BeforeAfter1
        title={item.title}
        subtitle={item.subtitle}
        beforeImageSrc={item.beforeImageSrc}
        afterImageSrc={item.afterImageSrc}
        beforeLabel={item.beforeLabel}
        afterLabel={item.afterLabel}
        beforeMetrics={item.beforeMetrics}
        afterMetrics={item.afterMetrics}
        feedbackLabel={item.feedbackLabel}
        feedbackText={item.feedbackText}
        imageFit={imageFit}
      />
      {item.ctaHref?.trim() && item.ctaLabel?.trim() ? (
        <div className="mt-3">
          <Button asChild size="sm" variant="outline" className="w-full sm:w-auto">
            <SmartLink href={item.ctaHref}>{item.ctaLabel}</SmartLink>
          </Button>
        </div>
      ) : null}
    </div>
  );

  return (
    <InViewLift delayMs={180}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto w-full max-w-7xl">
          <InViewLift delayMs={210}>
            <div className="mb-6 max-w-3xl">
              {label ? <p className="text-xs uppercase tracking-[0.24em] text-primary">{label}</p> : null}
              {title ? (
                <h2 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">
                  {title}
                </h2>
              ) : null}
              {subtitle ? <p className="mt-3 text-sm text-muted-foreground md:text-base">{subtitle}</p> : null}

              {snapCount > 1 ? (
                <div className="mt-4 flex items-center gap-3">
                  {Array.from({ length: snapCount }).map((_, index) => (
                    <button
                      key={`before-after-page-${index}`}
                      type="button"
                      onClick={() => api?.scrollTo(index)}
                      className={`h-2 rounded-full transition-all ${
                        index === selectedIndex ? "w-6 bg-primary" : "w-2 bg-foreground/30"
                      }`}
                      aria-label={`Gehe zu Slide ${index + 1}`}
                    />
                  ))}
                  <span className="text-xs text-muted-foreground">
                    {selectedIndex + 1} / {snapCount}
                  </span>
                </div>
              ) : null}
            </div>
          </InViewLift>

          <InViewLift delayMs={240}>
            <div className="relative">
              <Carousel
                setApi={setApi}
                opts={{
                  align: "start",
                  loop: true,
                  watchDrag: (_emblaApi, event) => {
                    const target = event.target;
                    if (target instanceof Element) {
                      return !target.closest('[data-before-after-slider="true"]');
                    }
                    return true;
                  },
                }}
              >
                <CarouselContent>
                  {items.map((item, index) => (
                    <CarouselItem key={item.id} className="basis-full md:basis-1/2">
                      <InViewLift delayMs={240 + index * 60}>
                        {renderCard(item)}
                      </InViewLift>
                    </CarouselItem>
                  ))}
                </CarouselContent>
                {items.length > 2 ? (
                  <>
                    <CarouselPrevious className="-left-5 border-border/70 bg-background/90 backdrop-blur md:-left-6" />
                    <CarouselNext className="-right-5 border-border/70 bg-background/90 backdrop-blur md:-right-6" />
                  </>
                ) : null}
              </Carousel>

            </div>
          </InViewLift>
        </div>
      </section>
    </InViewLift>
  );
}
