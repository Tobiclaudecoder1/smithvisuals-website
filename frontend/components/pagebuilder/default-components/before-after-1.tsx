"use client";

import { cn } from "@/lib/utils";
import { GripVertical } from "lucide-react";
import Image from "next/image";
import { useMemo, useRef, useState } from "react";

export type BeforeAfterProps = {
  title?: string;
  subtitle?: string;
  beforeImageSrc: string;
  afterImageSrc: string;
  beforeLabel?: string;
  afterLabel?: string;
  /** List of metric items displayed vertically (e.g. ["Score 42", "Woche 1"]) */
  beforeMetrics?: string[];
  /** List of metric items displayed vertically (e.g. ["Score 88", "Woche 12"]) */
  afterMetrics?: string[];
  feedbackLabel?: string;
  /** HTML string rendered via dangerouslySetInnerHTML */
  feedbackText?: string;
  initialSliderPosition?: number;
  /**
   * How the images fill the container.
   * - "contain-top"  (default) — full image visible, aligned to top. Best for body-transformation portraits.
   * - "contain"      — full image visible, centred. Good for symmetric shots.
   * - "cover"        — fills frame, may crop. Good when both images have identical framing.
   */
  imageFit?: "contain-top" | "contain" | "cover";
  className?: string;
};

function clampPosition(value: number) {
  return Math.min(95, Math.max(5, value));
}

export default function BeforeAfter1({
  title,
  subtitle,
  beforeImageSrc,
  afterImageSrc,
  beforeLabel,
  afterLabel,
  beforeMetrics,
  afterMetrics,
  feedbackLabel,
  feedbackText,
  initialSliderPosition = 50,
  imageFit = "contain-top",
  className,
}: BeforeAfterProps) {
  const imgClass =
    imageFit === "cover"
      ? "object-cover"
      : imageFit === "contain"
        ? "object-contain"
        : "object-contain object-top";
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [position, setPosition] = useState(clampPosition(initialSliderPosition));
  const [isDragging, setIsDragging] = useState(false);

  const dividerStyle = useMemo(() => ({ left: `${position}%` }), [position]);
  const afterClipStyle = useMemo(
    () => ({ clipPath: `inset(0 ${100 - position}% 0 0)` }),
    [position],
  );
  const hasBeforeMetrics = Array.isArray(beforeMetrics) && beforeMetrics.some((m) => m.trim());
  const hasAfterMetrics = Array.isArray(afterMetrics) && afterMetrics.some((m) => m.trim());
  const hasFeedback = typeof feedbackText === "string" && feedbackText.trim().length > 0;

  const updateFromClientX = (clientX: number) => {
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const nextPosition = ((clientX - rect.left) / rect.width) * 100;
    setPosition(clampPosition(nextPosition));
  };

  return (
    <article
      data-before-after-slider="true"
      className={cn("rounded-2xl border border-border/70 bg-card/60 p-4", className)}
    >
      {(title || subtitle) ? (
        <div className="mb-3 space-y-1">
          {title ? <p className="text-base font-semibold tracking-tight md:text-lg">{title}</p> : null}
          {subtitle ? <p className="text-xs text-muted-foreground md:text-sm">{subtitle}</p> : null}
        </div>
      ) : null}

      <div
        ref={containerRef}
        data-before-after-slider="true"
        className="relative h-[360px] w-full select-none overflow-hidden rounded-xl border border-border/70 bg-background touch-none sm:h-[420px]"
        onPointerDown={(event) => {
          event.stopPropagation();
          event.currentTarget.setPointerCapture(event.pointerId);
          setIsDragging(true);
          updateFromClientX(event.clientX);
        }}
        onPointerMove={(event) => {
          event.stopPropagation();
          if (!isDragging) return;
          updateFromClientX(event.clientX);
        }}
        onPointerUp={(event) => {
          event.stopPropagation();
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          setIsDragging(false);
        }}
        onPointerCancel={(event) => {
          event.stopPropagation();
          if (event.currentTarget.hasPointerCapture(event.pointerId)) {
            event.currentTarget.releasePointerCapture(event.pointerId);
          }
          setIsDragging(false);
        }}
      >
        {beforeImageSrc ? (
          <Image
            src={beforeImageSrc}
            alt={`${beforeLabel} Bild`}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className={imgClass}
          />
        ) : (
          <div className="absolute inset-0 bg-muted" />
        )}
        <div className="absolute inset-0" style={afterClipStyle}>
          {afterImageSrc ? (
            <Image
              src={afterImageSrc}
              alt={`${afterLabel} Bild`}
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className={imgClass}
            />
          ) : (
            <div className="absolute inset-0 bg-muted" />
          )}
        </div>

        {beforeLabel ? (
          <div className="absolute left-3 top-3 rounded-md border border-border/70 bg-background/85 px-2 py-1 text-[11px] font-medium text-foreground/90 backdrop-blur">
            {beforeLabel}
          </div>
        ) : null}
        {afterLabel ? (
          <div className="absolute right-3 top-3 rounded-md border border-border/70 bg-background/85 px-2 py-1 text-[11px] font-medium text-foreground/90 backdrop-blur">
            {afterLabel}
          </div>
        ) : null}

        <div className="pointer-events-none absolute inset-y-0 z-20 w-[2px] bg-white/90 shadow-[0_0_12px_rgba(255,255,255,0.65)]" style={dividerStyle} />
        <div
          className="pointer-events-none absolute top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/70 bg-black/65 p-2 text-white backdrop-blur"
          style={dividerStyle}
        >
          <GripVertical className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-3">
        <input
          data-before-after-slider="true"
          type="range"
          min={5}
          max={95}
          value={position}
          onPointerDown={(event) => event.stopPropagation()}
          onChange={(event) => setPosition(clampPosition(Number(event.target.value)))}
          className="w-full accent-primary"
          aria-label="Vorher-Nachher Slider"
        />
      </div>

      {hasBeforeMetrics || hasAfterMetrics ? (
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          <div className="rounded-lg border border-border bg-background/70 px-3 py-2">
            {beforeLabel ? <p className="text-muted-foreground">{beforeLabel}</p> : null}
            {hasBeforeMetrics ? (
              <ul className="mt-1 flex flex-col gap-0.5">
                {beforeMetrics!.filter((m) => m.trim()).map((metric, i) => (
                  <li key={i} className="font-semibold text-foreground">{metric}</li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="rounded-lg border border-border bg-background/70 px-3 py-2">
            {afterLabel ? <p className="text-muted-foreground">{afterLabel}</p> : null}
            {hasAfterMetrics ? (
              <ul className="mt-1 flex flex-col gap-0.5">
                {afterMetrics!.filter((m) => m.trim()).map((metric, i) => (
                  <li key={i} className="font-semibold text-foreground">{metric}</li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      ) : null}

      {hasFeedback ? (
        <div className="mt-3 rounded-xl border border-border bg-background/75 px-3 py-3">
          {feedbackLabel ? (
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary/85">
              {feedbackLabel}
            </p>
          ) : null}
          <div
            className="mt-2 text-sm leading-6 text-foreground/90 [&>p]:mb-1 [&>ul]:list-disc [&>ul]:pl-4"
            dangerouslySetInnerHTML={{ __html: feedbackText! }}
          />
        </div>
      ) : null}
    </article>
  );
}
