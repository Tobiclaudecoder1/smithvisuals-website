"use client";

import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import { DEFAULT_CUSTOMERS } from "@/components/pagebuilder/default-components/shared/default-customers";
import { cn } from "@/lib/utils";
import Image from "next/image";
import { useEffect, useMemo, useState } from "react";

export type CustomerItem = {
  id: string;
  name: string;
  role: string;
  imageSrc: string;
  badge?: string;
};

type OurCustomersProps = {
  title?: string;
  label?: string;
  lable?: string;
  customers?: CustomerItem[];
  customer?: CustomerItem[];
  autoSlide?: boolean;
  autoSlideMs?: number;
};

function clampInterval(value: number | undefined) {
  if (typeof value !== "number" || Number.isNaN(value)) {
    return 4500;
  }

  return Math.min(10000, Math.max(2000, Math.trunc(value)));
}

export default function OurCustomers({
  title,
  label,
  lable,
  customers,
  customer,
  autoSlide = true,
  autoSlideMs,
}: OurCustomersProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [snapCount, setSnapCount] = useState(0);
  const resolvedCustomers = useMemo(
    () => customers ?? customer ?? DEFAULT_CUSTOMERS,
    [customer, customers],
  );
  const resolvedLabel = label ?? lable;
  const intervalMs = clampInterval(autoSlideMs);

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

  useEffect(() => {
    if (!api || !autoSlide || snapCount <= 1) {
      return;
    }

    const id = window.setInterval(() => {
      if (api.canScrollNext()) {
        api.scrollNext();
        return;
      }

      api.scrollTo(0);
    }, intervalMs);

    return () => window.clearInterval(id);
  }, [api, autoSlide, intervalMs, snapCount]);

  if (resolvedCustomers.length === 0) {
    return null;
  }

  return (
    <InViewLift delayMs={270}>
      <section className="relative overflow-hidden px-4 py-14 md:py-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,hsl(var(--primary)/0.15),transparent_35%),radial-gradient(circle_at_82%_72%,hsl(var(--primary)/0.08),transparent_30%)]" />
        <div className="relative mx-auto w-full max-w-[1500px]">
          <InViewLift delayMs={300}>
            <div className="mx-auto mb-8 max-w-4xl text-center md:mb-10">
              {resolvedLabel ? (
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary/90">
                  {resolvedLabel}
                </p>
              ) : null}
              {title ? (
                <h2 className="mt-3 text-balance text-3xl font-semibold tracking-tight text-foreground md:text-5xl">
                  {title}
                </h2>
              ) : null}
            </div>
          </InViewLift>

          <InViewLift delayMs={340}>
            <Carousel
              setApi={setApi}
              opts={{ align: "center", loop: resolvedCustomers.length > 2 }}
              className="w-full"
            >
              <CarouselContent>
                {resolvedCustomers.map((entry, index) => {
                  const isActive = index === selectedIndex;

                  return (
                    <CarouselItem
                      key={entry.id}
                      className="basis-[84%] sm:basis-[60%] lg:basis-[40%] xl:basis-[32%] 2xl:basis-[26%]"
                    >
                      <article
                        className={cn(
                          "group relative h-[420px] overflow-hidden rounded-2xl border border-border/60 bg-card transition-all duration-300 md:h-[520px]",
                          isActive
                            ? "scale-[1.01] shadow-[0_16px_40px_hsl(var(--foreground)/0.22)]"
                            : "opacity-75 hover:opacity-90",
                        )}
                      >
                        {entry.imageSrc ? (
                          <Image
                            src={entry.imageSrc}
                            alt={entry.name}
                            fill
                            sizes="(max-width: 640px) 84vw, (max-width: 1024px) 60vw, 32vw"
                            className="object-cover object-center"
                          />
                        ) : (
                          <div className="absolute inset-0 bg-muted" />
                        )}
                        <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/20 to-black/10" />
                        <div className="absolute bottom-0 left-0 right-0 p-4 md:p-5">
                          {entry.badge ? (
                            <span className="mb-3 inline-flex rounded-md bg-primary px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em] text-primary-foreground">
                              {entry.badge}
                            </span>
                          ) : null}
                          <h3 className="text-xl font-semibold text-white md:text-[2rem] md:leading-none">
                            {entry.name}
                          </h3>
                          <p className="mt-1 text-sm text-white/85 md:text-base">{entry.role}</p>
                        </div>
                      </article>
                    </CarouselItem>
                  );
                })}
              </CarouselContent>

              <CarouselPrevious className="left-2 hidden border-border/70 bg-background/90 backdrop-blur md:inline-flex" />
              <CarouselNext className="right-2 hidden border-border/70 bg-background/90 backdrop-blur md:inline-flex" />
            </Carousel>
          </InViewLift>

          {snapCount > 1 ? (
            <InViewLift delayMs={390}>
              <div className="mx-auto mt-6 w-full max-w-xl space-y-3">
                <input
                  aria-label="Customer slider progress"
                  type="range"
                  min={0}
                  max={Math.max(snapCount - 1, 0)}
                  value={selectedIndex}
                  onChange={(event) => api?.scrollTo(Number(event.target.value))}
                  className="h-1.5 w-full cursor-pointer accent-primary"
                />
                <div className="flex justify-center gap-2">
                  {Array.from({ length: snapCount }).map((_, index) => (
                    <button
                      key={`dot-${index}`}
                      type="button"
                      onClick={() => api?.scrollTo(index)}
                      className={cn(
                        "h-2 rounded-full transition-all",
                        index === selectedIndex
                          ? "w-8 bg-primary"
                          : "w-2 bg-muted-foreground/40 hover:bg-muted-foreground/65",
                      )}
                      aria-label={`Go to slide ${index + 1}`}
                    />
                  ))}
                </div>
              </div>
            </InViewLift>
          ) : null}
        </div>
      </section>
    </InViewLift>
  );
}
