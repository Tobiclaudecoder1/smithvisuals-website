import { cn } from "@/lib/utils";

type LoadingSkeletonProps = {
  lines?: number;
  widths?: string[];
  lineHeight?: number;
  showAvatar?: boolean;
  avatarSize?: number;
  className?: string;
};

type LoadingProps = {
  label?: string;
  animation?: "dots" | "spinner";
  className?: string;
  skeleton?: LoadingSkeletonProps;
};

export default function Loading({
  label,
  animation = "dots",
  className,
  skeleton,
}: LoadingProps) {
  if (skeleton) {
    const lineCount = Math.min(
      8,
      Math.max(1, skeleton.lines ?? skeleton.widths?.length ?? 3),
    );
    const lineHeight = Math.min(24, Math.max(8, skeleton.lineHeight ?? 12));
    const avatarSize = Math.min(72, Math.max(24, skeleton.avatarSize ?? 40));
    const defaultWidths = ["92%", "78%", "64%", "48%"];

    return (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "w-full rounded-2xl border border-border/70 bg-card/70 p-4 backdrop-blur-sm",
          className,
          skeleton.className,
        )}
      >
        <div className="flex items-start gap-3">
          {skeleton.showAvatar ? (
            <div
              aria-hidden="true"
              className="relative shrink-0 overflow-hidden rounded-full bg-muted/60"
              style={{ width: avatarSize, height: avatarSize }}
            >
              <span className="absolute inset-0 animate-[skeleton-shimmer_1.4s_ease-in-out_infinite] bg-[linear-gradient(100deg,transparent,rgba(255,255,255,0.45),transparent)]" />
            </div>
          ) : null}

          <div className="flex w-full flex-col gap-2">
            {Array.from({ length: lineCount }).map((_, index) => {
              const fallbackWidth =
                defaultWidths[index % defaultWidths.length] ??
                defaultWidths[defaultWidths.length - 1];
              const width = skeleton.widths?.[index] ?? fallbackWidth;

              return (
                <div
                  key={`skeleton-line-${index}`}
                  aria-hidden="true"
                  className="relative overflow-hidden rounded-md bg-muted/60"
                  style={{ width, height: lineHeight }}
                >
                  <span className="absolute inset-0 animate-[skeleton-shimmer_1.4s_ease-in-out_infinite] bg-[linear-gradient(100deg,transparent,rgba(255,255,255,0.45),transparent)]" />
                </div>
              );
            })}
          </div>
        </div>

        <span className="sr-only">{label ?? "Loading content"}</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full border border-border/70 bg-card/80 px-3 py-2 shadow-sm backdrop-blur-sm",
        className,
      )}
    >
      {animation === "spinner" ? (
        <span aria-hidden="true" className="relative inline-flex h-4 w-4">
          <span className="absolute inset-0 animate-spin rounded-full border-2 border-muted-foreground/25 border-t-primary" />
          <span className="absolute inset-[5px] rounded-full bg-primary/80" />
        </span>
      ) : (
        <span aria-hidden="true" className="inline-flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-[loader-pulse_1s_ease-in-out_infinite]" />
          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-[loader-pulse_1s_ease-in-out_120ms_infinite]" />
          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-[loader-pulse_1s_ease-in-out_240ms_infinite]" />
        </span>
      )}
      {label ? <p className="text-sm font-medium text-muted-foreground">{label}</p> : null}
      <span className="sr-only">{label ?? "Loading"}</span>
    </div>
  );
}
