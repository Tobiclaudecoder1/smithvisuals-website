"use client";

import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Check, ArrowRight } from "lucide-react";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type CardGridItem = {
  id: string;
  icon?: string;
  imageSrc?: string;
  imageAlt?: string;
  imageObjectPosition?: string;
  badge?: string;
  title: string;
  subtitle?: string;
  description?: string;
  features?: string[];
  price?: string;
  priceNote?: string;
  ctaLabel?: string;
  ctaHref?: string;
  highlighted?: boolean;
};

export type CardGrid1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  headerAlign?: "left" | "center" | "right";
  items?: CardGridItem[];
  columns?: 2 | 3 | 4;
  variant?: "default" | "bordered" | "elevated";
  gap?: "sm" | "md" | "lg";
  className?: string;
};

// ---------------------------------------------------------------------------
// Defaults
// ---------------------------------------------------------------------------

const DEFAULT_ITEMS: CardGridItem[] = [
  {
    id: "card-1",
    icon: "🎯",
    title: "Klare Struktur",
    description: "Kein Raten, kein Zufall. Dein Plan ist individuell und messbar – von Tag eins an.",
    features: ["Wöchentliche Check-ins", "Angepasste Progression", "Klare Milestones"],
    ctaLabel: "Mehr erfahren",
    ctaHref: "#",
  },
  {
    id: "card-2",
    icon: "💪",
    title: "Maximale Ergebnisse",
    description: "Basierend auf Erfahrung, nicht auf Trends. Methoden die wirklich funktionieren.",
    features: ["Evidenzbasiertes Vorgehen", "Prozessoptimierung", "Qualitätssicherung"],
    ctaLabel: "Mehr erfahren",
    ctaHref: "#",
  },
  {
    id: "card-3",
    icon: "🧠",
    title: "Mentale Stärke",
    description: "Jede Veränderung beginnt im Kopf. Disziplin, Fokus und Ausdauer werden systematisch aufgebaut.",
    features: ["Mentale Begleitung", "Gewohnheitsaufbau", "Langfristige Motivation"],
    ctaLabel: "Mehr erfahren",
    ctaHref: "#",
  },
];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function safeItems(raw: unknown): CardGridItem[] {
  if (!Array.isArray(raw) || raw.length === 0) return DEFAULT_ITEMS;
  return raw.map((item, i) => {
    const r = (item ?? {}) as Record<string, unknown>;
    return {
      id: typeof r.id === "string" ? r.id : `item-${i}`,
      icon: typeof r.icon === "string" ? r.icon : undefined,
      imageSrc: typeof r.imageSrc === "string" ? r.imageSrc : undefined,
      imageAlt: typeof r.imageAlt === "string" ? r.imageAlt : undefined,
      imageObjectPosition: typeof r.imageObjectPosition === "string" ? r.imageObjectPosition : undefined,
      badge: typeof r.badge === "string" ? r.badge : undefined,
      title: typeof r.title === "string" ? r.title : "",
      subtitle: typeof r.subtitle === "string" ? r.subtitle : undefined,
      description: typeof r.description === "string" ? r.description : undefined,
      features: Array.isArray(r.features) ? (r.features as string[]).filter((f) => typeof f === "string") : undefined,
      price: typeof r.price === "string" ? r.price : undefined,
      priceNote: typeof r.priceNote === "string" ? r.priceNote : undefined,
      ctaLabel: typeof r.ctaLabel === "string" ? r.ctaLabel : undefined,
      ctaHref: typeof r.ctaHref === "string" ? r.ctaHref : undefined,
      highlighted: r.highlighted === true,
    };
  });
}

const COLUMNS_CLASS: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-2 lg:grid-cols-3",
  4: "sm:grid-cols-2 lg:grid-cols-4",
};

const GAP_CLASS: Record<string, string> = {
  sm: "gap-3",
  md: "gap-4 md:gap-6",
  lg: "gap-6 md:gap-8",
};

const HEADER_ALIGN_CLASS: Record<string, string> = {
  left: "text-left",
  center: "text-center",
  right: "text-right",
};

// ---------------------------------------------------------------------------
// Item card
// ---------------------------------------------------------------------------

function ItemCard({
  item,
  delayMs,
  variant,
}: {
  item: CardGridItem;
  delayMs: number;
  variant: CardGrid1Props["variant"];
}) {
  const hasImage = Boolean(item.imageSrc);

  return (
    <InViewLift delayMs={delayMs}>
      <div
        className={cn(
          "group flex h-full flex-col overflow-hidden rounded-2xl transition-all duration-300",
          item.highlighted && "ring-2 ring-primary ring-offset-2 ring-offset-background",
          variant === "bordered" && "border border-border hover:border-primary/30 hover:shadow-md",
          variant === "elevated" && "shadow-md hover:shadow-xl hover:shadow-primary/10",
          (variant === "default" || !variant) && "border border-border/50 bg-card hover:border-primary/25 hover:shadow-lg",
        )}
      >
        {/* Optional image */}
        {hasImage && (
          <div className="relative h-44 w-full shrink-0 overflow-hidden">
            <Image
              src={item.imageSrc!}
              alt={item.imageAlt ?? ""}
              fill
              className="object-cover transition-transform duration-500 group-hover:scale-105"
              style={{ objectPosition: item.imageObjectPosition ?? "center center" }}
            />
            {item.highlighted && (
              <div className="absolute inset-0 bg-linear-to-b from-transparent to-primary/10" />
            )}
          </div>
        )}

        <div className="flex flex-1 flex-col gap-3 p-6">
          {/* Badge */}
          {item.badge && (
            <div className="inline-flex w-fit rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-primary">
              {item.badge}
            </div>
          )}

          {/* Icon */}
          {item.icon && !hasImage && (
            <div className="text-3xl leading-none">{item.icon}</div>
          )}

          {/* Title */}
          <h3 className={cn("text-base font-bold tracking-tight text-foreground", item.highlighted && "text-primary")}>
            {item.title}
          </h3>

          {/* Subtitle */}
          {item.subtitle && (
            <p className="text-xs font-medium text-muted-foreground">{item.subtitle}</p>
          )}

          {/* Description */}
          {item.description && (
            <p className="text-sm leading-relaxed text-foreground/75">{item.description}</p>
          )}

          {/* Price */}
          {item.price && (
            <div className="space-y-0.5">
              <p className="text-2xl font-black tracking-tight text-foreground">{item.price}</p>
              {item.priceNote && <p className="text-xs text-muted-foreground">{item.priceNote}</p>}
            </div>
          )}

          {/* Features */}
          {item.features && item.features.length > 0 && (
            <ul className="mt-1 space-y-2">
              {item.features.map((feature, i) => (
                <li key={i} className="flex items-start gap-2">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                  <span className="text-xs leading-relaxed text-foreground/70">{feature}</span>
                </li>
              ))}
            </ul>
          )}

          {/* CTA */}
          {item.ctaLabel && item.ctaHref && (
            <div className="mt-auto pt-2">
              <Link
                href={item.ctaHref}
                className="group/link inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.14em] text-primary transition-colors hover:text-primary/80"
              >
                {item.ctaLabel}
                <ArrowRight className="h-3 w-3 transition-transform duration-300 group-hover/link:translate-x-0.5" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </InViewLift>
  );
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function CardGrid1({
  label,
  title,
  subtitle,
  headerAlign = "center",
  items,
  columns = 3,
  variant = "default",
  gap = "md",
  className,
}: CardGrid1Props) {
  const safeItemList = safeItems(items);
  const cols = COLUMNS_CLASS[columns] ?? COLUMNS_CLASS[3];
  const gapClass = GAP_CLASS[gap] ?? GAP_CLASS.md;
  const headerAlignClass = HEADER_ALIGN_CLASS[headerAlign] ?? HEADER_ALIGN_CLASS.center;

  return (
    <section className={cn("px-4 py-12 md:py-16", className)}>
      <div className="mx-auto max-w-6xl">
        {/* Section header */}
        {(label || title || subtitle) && (
          <InViewLift delayMs={80}>
            <div className={cn("mb-10", headerAlignClass)}>
              {label && (
                <div className="inline-flex rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
                  {label}
                </div>
              )}
              {title && (
                <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">{title}</h2>
              )}
              {subtitle && (
                <p className="mt-3 text-sm text-muted-foreground md:text-base">{subtitle}</p>
              )}
            </div>
          </InViewLift>
        )}

        {/* Grid */}
        <div className={cn("grid grid-cols-1", gapClass, cols)}>
          {safeItemList.map((item, index) => (
            <ItemCard
              key={item.id}
              item={item}
              delayMs={120 + index * 60}
              variant={variant}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
