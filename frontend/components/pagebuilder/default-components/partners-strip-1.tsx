"use client";

import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { useMemo } from "react";
import type { CSSProperties } from "react";

export type PartnerItem = {
  id: string;
  name: string;
  iconSrc?: string;
  iconAlt?: string;
  href?: string;
  label?: string;
  /** Open link in new tab */
  openInNewTab?: boolean;
};

export type PartnersStrip1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  speedPxPerSecond?: number;
  items?: PartnerItem[];
  /** Max icon height in px */
  itemSize?: number;
};

export const DEFAULT_PARTNER_ITEMS: PartnerItem[] = [
  { id: "partner-1", name: "Partner 1", iconSrc: "", label: "Partner", href: "", openInNewTab: true },
  { id: "partner-2", name: "Partner 2", iconSrc: "", label: "Partner", href: "", openInNewTab: true },
  { id: "partner-3", name: "Partner 3", iconSrc: "", label: "Partner", href: "", openInNewTab: true },
  { id: "partner-4", name: "Partner 4", iconSrc: "", label: "Partner", href: "", openInNewTab: true },
  { id: "partner-5", name: "Partner 5", iconSrc: "", label: "Partner", href: "", openInNewTab: true },
  { id: "partner-6", name: "Partner 6", iconSrc: "", label: "Partner", href: "", openInNewTab: true },
];

function clampSpeed(value: number | undefined) {
  if (typeof value !== "number" || Number.isNaN(value)) return 44;
  return Math.max(18, Math.min(120, value));
}

function buildLoopItems(source: PartnerItem[]): PartnerItem[] {
  if (source.length === 0) return [];

  const minItems = Math.max(12, source.length * 3);
  const queue: PartnerItem[] = [];

  for (let i = 0; i < minItems; i += 1) {
    queue.push(source[i % source.length]!);
  }

  return queue;
}

export default function PartnersStrip1({
  label,
  title,
  subtitle,
  speedPxPerSecond = 44,
  items,
  itemSize = 80,
}: PartnersStrip1Props) {
  const safeItems = useMemo(() => (Array.isArray(items) ? items : []), [items]);
  const loopItems = useMemo(() => buildLoopItems(safeItems), [safeItems]);
  const speed = clampSpeed(speedPxPerSecond);

  const durationSeconds = useMemo(() => {
    if (loopItems.length === 0) return 20;

    const approxItemWidth = Math.max(itemSize * 1.1, 72) + 28;
    const distancePx = loopItems.length * approxItemWidth;
    const duration = distancePx / speed;

    return Math.max(14, Math.min(90, duration));
  }, [itemSize, loopItems.length, speed]);

  if (loopItems.length === 0) return null;

  const trackStyle = {
    "--partners-duration": `${durationSeconds}s`,
  } as CSSProperties;

  const renderPartner = (item: PartnerItem, key: string) => {
    const content = (
      <article className="group relative flex items-center justify-center rounded-xl px-2 py-1.5 transition-transform duration-300 hover:-translate-y-1.5">
        <div className="flex items-center justify-center" style={{ minHeight: itemSize }}>
          {item.iconSrc ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.iconSrc}
              alt={item.iconAlt ?? item.name}
              className="h-auto w-auto max-h-full max-w-full object-contain"
              style={{ maxHeight: itemSize, maxWidth: Math.round(itemSize * 2.8) }}
              loading="eager"
            />
          ) : (
            <span className="text-sm font-medium text-muted-foreground">{item.name}</span>
          )}
        </div>

        {item.label ? (
          <Badge className="pointer-events-none absolute left-1/2 top-full z-20 -translate-x-1/2 whitespace-nowrap rounded-md bg-primary/95 text-[10px] font-semibold uppercase tracking-[0.12em] text-primary-foreground opacity-0 transition-all duration-300 group-hover:translate-y-1.5 group-hover:opacity-100">
            {item.label}
          </Badge>
        ) : null}
      </article>
    );

    if (item.href) {
      return (
        <Link
          key={key}
          href={item.href}
          className="block pb-1"
          {...(item.openInNewTab ? { target: "_blank", rel: "noreferrer" } : {})}
        >
          {content}
        </Link>
      );
    }

    return (
      <div key={key} className="pb-1">
        {content}
      </div>
    );
  };

  return (
    <InViewLift delayMs={170}>
      <section className="px-4 py-4 md:py-4">
        <div className="mx-auto w-full max-w-6xl">
          <div className="mb-2 max-w-3xl">
            {label ? <p className="text-xs uppercase tracking-[0.24em] text-primary">{label}</p> : null}
            {title ? (
              <h2 className="mt-2 text-balance text-3xl font-semibold tracking-tight md:text-5xl">
                {title}
              </h2>
            ) : null}
            {subtitle ? <p className="mt-3 text-sm text-muted-foreground md:text-base">{subtitle}</p> : null}
          </div>

          <div className="relative px-1 py-2 md:px-2 md:py-3">
            <div className="partners-marquee overflow-hidden overflow-y-visible pb-1 mask-[linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
              <div className="partners-track flex w-max items-end will-change-transform" style={trackStyle}>
                <div className="flex items-end gap-x-4 pr-4 md:gap-x-6 md:pr-6">
                  {loopItems.map((item, index) => renderPartner(item, `a-${item.id}-${index}`))}
                </div>
                <div aria-hidden className="flex items-end gap-x-4 pr-4 md:gap-x-6 md:pr-6">
                  {loopItems.map((item, index) => renderPartner(item, `b-${item.id}-${index}`))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <style jsx>{`
          .partners-track {
            animation: partners-marquee var(--partners-duration) linear infinite;
          }

          .partners-marquee:hover .partners-track,
          .partners-marquee:focus-within .partners-track {
            animation-play-state: paused;
          }

          @keyframes partners-marquee {
            from {
              transform: translate3d(0, 0, 0);
            }
            to {
              transform: translate3d(-50%, 0, 0);
            }
          }

          @media (prefers-reduced-motion: reduce) {
            .partners-track {
              animation: none;
              transform: none;
            }
          }
        `}</style>
      </section>
    </InViewLift>
  );
}
