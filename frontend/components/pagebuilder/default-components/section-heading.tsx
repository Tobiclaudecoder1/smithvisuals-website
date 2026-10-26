import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SectionHeadingProps = {
  /** Small uppercase eyebrow label above the title (shown in primary color) */
  label?: string;
  title?: string;
  subtitle?: string;
  align?: "left" | "center" | "right";
  titleSize?: "sm" | "md" | "lg" | "xl";
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const TITLE_SIZE: Record<string, string> = {
  sm: "text-xl font-bold md:text-2xl",
  md: "text-2xl font-bold md:text-3xl",
  lg: "text-3xl font-bold md:text-4xl",
  xl: "text-4xl font-bold md:text-5xl",
};

const ALIGN: Record<string, string> = {
  left:   "text-left",
  center: "text-center",
  right:  "text-right",
};

export default function SectionHeading({
  label,
  title,
  subtitle,
  align = "left",
  titleSize = "lg",
}: SectionHeadingProps) {
  if (!label && !title && !subtitle) return null;

  const alignClass  = ALIGN[align]     ?? ALIGN.left;
  const titleClass  = TITLE_SIZE[titleSize] ?? TITLE_SIZE.lg;

  return (
    <div className={cn("flex flex-col gap-2", alignClass)}>
      {label ? (
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-primary">
          {label}
        </p>
      ) : null}
      {title ? (
        <h2 className={cn("tracking-tight text-foreground", titleClass)}>
          {title}
        </h2>
      ) : null}
      {subtitle ? (
        <p className="text-sm leading-relaxed text-muted-foreground md:text-base">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
