"use client";

import { useState, useCallback } from "react";
import { motion, easeOut } from "motion/react";
import Image from "next/image";
import SmartLink from "@/components/ui/smart-link";
import { Button } from "@/components/ui/button";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Shared fields for both publication & book items */
type BaseItem = {
  badge?: string;
  year?: string;
  /** Front side */
  frontTitle?: string;
  frontSubtitle?: string;
  frontBgColor?: string;
  frontImageSrc?: string;
  frontImageAlt?: string;
  frontImageFit?: "cover" | "contain" | "fill";
  frontImagePosition?: string;
  frontTextColor?: string;
  /** Back side */
  backTitle?: string;
  backSubtitle?: string;
  backBody?: string;
  backBgColor?: string;
  backImageSrc?: string;
  backImageAlt?: string;
  backTextColor?: string;
  /** CTA */
  ctaLabel?: string;
  ctaHref?: string;
};

export type PublicationItem = BaseItem & {
  platform?: string;
  doi?: string;
  sampleSize?: string;
  tags?: string[];
};

export type BookItem = BaseItem & {
  details?: string;
  isbn?: string;
};

export type Publications1Props = {
  /** Small uppercase eyebrow label — shown in primary color */
  label?: string;
  /** Main section heading — shown in foreground color */
  title?: string;
  /** Subline below title — shown in muted color */
  subtitle?: string;
  publicationItems?: PublicationItem[];
  bookItems?: BookItem[];
  /** Grid columns (default: 2) */
  columns?: 1 | 2 | 3 | 4;
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const FLIP_VARIANTS = {
  front: { rotateY: 0,   transition: { duration: 0.45, ease: easeOut } },
  back:  { rotateY: 180, transition: { duration: 0.45, ease: easeOut } },
};

const COLS_CLASS: Record<number, string> = {
  1: "grid-cols-1",
  2: "grid-cols-1 md:grid-cols-2",
  3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 md:grid-cols-2 lg:grid-cols-4",
};

// ---------------------------------------------------------------------------
// Flip card (works for both types)
// ---------------------------------------------------------------------------

function FlipCard({ item, meta }: {
  item: BaseItem;
  meta?: React.ReactNode; // extra back-side meta (doi, isbn etc.)
}) {
  const [flipped, setFlipped] = useState(false);
  const isTouchDevice = typeof window !== "undefined" && "ontouchstart" in window;

  const handleClick  = useCallback(() => { if (isTouchDevice) setFlipped((f) => !f); }, [isTouchDevice]);
  const handleEnter  = useCallback(() => { if (!isTouchDevice) setFlipped(true);  }, [isTouchDevice]);
  const handleLeave  = useCallback(() => { if (!isTouchDevice) setFlipped(false); }, [isTouchDevice]);

  const hasFrontImage = !!item.frontImageSrc;
  const hasFrontColor = !!item.frontBgColor;
  const hasBackImage  = !!item.backImageSrc;
  const hasBackColor  = !!item.backBgColor;
  const frontOverlay  = hasFrontImage || hasFrontColor;
  const backOverlay   = hasBackImage  || hasBackColor;

  const frontStyle: React.CSSProperties = {
    ...(hasFrontColor && !hasFrontImage ? { backgroundColor: item.frontBgColor } : {}),
    ...(item.frontTextColor ? { color: item.frontTextColor } : {}),
  };
  const backStyle: React.CSSProperties = {
    ...(hasBackColor && !hasBackImage ? { backgroundColor: item.backBgColor } : {}),
    ...(item.backTextColor ? { color: item.backTextColor } : {}),
  };

  return (
    <div
      className="relative h-full min-h-[300px] w-full cursor-pointer"
      style={{ perspective: "1200px" }}
      onClick={handleClick}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
    >
      {/* FRONT */}
      <motion.div
        className={`absolute inset-0 flex flex-col overflow-hidden rounded-xl border border-border/60 ${!frontOverlay ? "bg-muted/40" : ""}`}
        animate={flipped ? "back" : "front"}
        variants={FLIP_VARIANTS}
        style={{ transformStyle: "preserve-3d", backfaceVisibility: "hidden", ...frontStyle }}
      >
        {hasFrontImage ? (
          <>
            <Image
              src={item.frontImageSrc!}
              alt={item.frontImageAlt ?? ""}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className={`object-${item.frontImageFit ?? "cover"}`}
              style={item.frontImagePosition ? { objectPosition: item.frontImagePosition } : undefined}
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/30 to-transparent" />
          </>
        ) : null}

        <div className="relative z-10 flex h-full flex-col justify-between p-5">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              {item.badge ? (
                <span className={`rounded px-2 py-0.5 text-[11px] font-semibold uppercase tracking-widest ${frontOverlay ? "bg-white/20 text-white" : "bg-primary/10 text-primary"}`}>
                  {item.badge}
                </span>
              ) : null}
              {item.year ? (
                <span className={`text-[11px] ${frontOverlay ? "text-white/70" : "text-muted-foreground"}`}>{item.year}</span>
              ) : null}
            </div>
            {item.frontTitle ? (
              <p className={`mt-3 line-clamp-5 text-sm font-semibold leading-relaxed ${frontOverlay ? "text-white" : "text-foreground"}`}>
                {item.frontTitle}
              </p>
            ) : null}
            {item.frontSubtitle ? (
              <p className={`mt-1.5 text-xs leading-relaxed ${frontOverlay ? "text-white/70" : "text-muted-foreground"}`}>
                {item.frontSubtitle}
              </p>
            ) : null}
          </div>
          <p className={`mt-4 text-[11px] italic ${frontOverlay ? "text-white/40" : "text-muted-foreground/50"}`}>
            Hover für Details →
          </p>
        </div>
      </motion.div>

      {/* BACK */}
      <motion.div
        className={`absolute inset-0 flex flex-col overflow-hidden rounded-xl border border-border/60 ${!backOverlay ? "bg-muted/40" : ""}`}
        initial={{ rotateY: 180 }}
        animate={flipped ? "front" : "back"}
        variants={FLIP_VARIANTS}
        style={{ transformStyle: "preserve-3d", backfaceVisibility: "hidden", rotateY: 180, ...backStyle }}
      >
        {hasBackImage ? (
          <>
            <Image
              src={item.backImageSrc!}
              alt={item.backImageAlt ?? ""}
              fill
              sizes="(min-width: 768px) 50vw, 100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-linear-to-t from-black/80 via-black/40 to-transparent" />
          </>
        ) : null}

        <div className="relative z-10 flex h-full flex-col justify-between p-5">
          <div className="flex flex-col gap-2">
            {item.backTitle ? (
              <p className={`line-clamp-4 text-sm font-semibold leading-relaxed ${backOverlay ? "text-white" : "text-foreground"}`}>
                {item.backTitle}
              </p>
            ) : null}
            {item.backSubtitle ? (
              <p className={`text-xs leading-relaxed ${backOverlay ? "text-white/80" : "text-muted-foreground"}`}>
                {item.backSubtitle}
              </p>
            ) : null}
            {item.backBody ? (
              <p className={`text-xs leading-relaxed ${backOverlay ? "text-white/70" : "text-muted-foreground"}`}>
                {item.backBody}
              </p>
            ) : null}
            {/* Extra meta injected by parent (doi/tags for pubs, isbn/details for books) */}
            {meta}
          </div>

          {item.ctaLabel && item.ctaHref ? (
            <Button
              asChild
              size="sm"
              variant={backOverlay ? "secondary" : "default"}
              className="mt-3 self-start"
              onClick={(e) => e.stopPropagation()}
            >
              <SmartLink href={item.ctaHref}>{item.ctaLabel}</SmartLink>
            </Button>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Typed wrappers
// ---------------------------------------------------------------------------

function PublicationCard({ item }: { item: PublicationItem }) {
  const backOverlay = !!(item.backImageSrc || item.backBgColor);
  const meta = (
    <>
      <div className="mt-0.5 flex flex-col gap-0.5">
        {item.platform   ? <p className={`text-[11px] ${backOverlay ? "text-white/60" : "text-muted-foreground"}`}>{item.platform}</p>  : null}
        {item.doi        ? <p className={`font-mono text-[11px] ${backOverlay ? "text-white/60" : "text-muted-foreground"}`}>DOI {item.doi}</p> : null}
        {item.sampleSize ? <p className={`text-[11px] ${backOverlay ? "text-white/60" : "text-muted-foreground"}`}>{item.sampleSize}</p> : null}
      </div>
      {Array.isArray(item.tags) && item.tags.length > 0 ? (
        <div className="mt-1 flex flex-wrap gap-1.5">
          {item.tags.map((tag) => (
            <span
              key={tag}
              className={`rounded-full border px-2 py-0.5 text-[10px] ${backOverlay ? "border-white/30 text-white/70" : "border-border/60 bg-background text-muted-foreground"}`}
            >
              {tag}
            </span>
          ))}
        </div>
      ) : null}
    </>
  );
  return <FlipCard item={item} meta={meta} />;
}

function BookCard({ item }: { item: BookItem }) {
  const backOverlay = !!(item.backImageSrc || item.backBgColor);
  const meta = (
    <div className="mt-0.5 flex flex-col gap-0.5">
      {item.details ? <p className={`text-[11px] ${backOverlay ? "text-white/60" : "text-muted-foreground"}`}>{item.details}</p> : null}
      {item.isbn    ? <p className={`font-mono text-[11px] ${backOverlay ? "text-white/60" : "text-muted-foreground"}`}>ISBN {item.isbn}</p> : null}
    </div>
  );
  return <FlipCard item={item} meta={meta} />;
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export default function Publications1({
  label,
  title,
  subtitle,
  publicationItems,
  bookItems,
  columns,
}: Publications1Props) {
  const pubs  = Array.isArray(publicationItems) ? publicationItems.filter(Boolean) : [];
  const books = Array.isArray(bookItems)        ? bookItems.filter(Boolean)        : [];
  const total = pubs.length + books.length;

  if (!label && !title && !subtitle && total === 0) return null;

  // columns can arrive as string from DB/prop-editor → normalise to number
  const numCols = Math.max(1, Math.min(4, Number(columns) || 2)) as 1 | 2 | 3 | 4;

  // Merge both arrays into one flat list — publications first, then books
  type GridItem = { kind: "pub"; item: PublicationItem } | { kind: "book"; item: BookItem };
  const allItems: GridItem[] = [
    ...pubs.map((item)  => ({ kind: "pub"  as const, item })),
    ...books.map((item) => ({ kind: "book" as const, item })),
  ];

  return (
    <InViewLift delayMs={100}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto w-full max-w-6xl">

          {/* Header */}
          {(label || title || subtitle) ? (
            <div className="mb-10">
              {label ? (
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.24em] text-primary">
                  {label}
                </p>
              ) : null}
              {title ? (
                <h2 className="text-3xl font-bold tracking-tight text-foreground md:text-4xl">
                  {title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground md:text-base">
                  {subtitle}
                </p>
              ) : null}
            </div>
          ) : null}

          {/* Grid — publications + books merged into one flat list */}
          {allItems.length > 0 ? (
            <div className={`grid gap-4 ${COLS_CLASS[numCols] ?? COLS_CLASS[2]}`}>
              {allItems.map((entry, i) => (
                <InViewLift key={i} delayMs={100 + i * 60}>
                  <div className="h-full min-h-[300px]">
                    {entry.kind === "pub"
                      ? <PublicationCard item={entry.item} />
                      : <BookCard       item={entry.item} />
                    }
                  </div>
                </InViewLift>
              ))}
            </div>
          ) : null}

        </div>
      </section>
    </InViewLift>
  );
}
