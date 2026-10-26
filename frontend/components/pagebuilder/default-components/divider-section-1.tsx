import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";

type DividerSection1Props = {
  style?: "line" | "dots" | "gradient" | "space";
  height?: "sm" | "md" | "lg";
  label?: string;
};

const HEIGHT_MAP = {
  sm: "py-4",
  md: "py-8",
  lg: "py-14",
} as const;

export default function DividerSection1({
  style,
  height,
  label,
}: DividerSection1Props) {
  const h = HEIGHT_MAP[height ?? "md"];
  const variant = style ?? "line";

  return (
    <InViewLift delayMs={30}>
      <section className={`px-4 ${h}`}>
        <div className="mx-auto w-full max-w-6xl">
          {variant === "space" ? (
            <div />
          ) : null}

          {variant === "line" ? (
            <div className="relative flex items-center">
              <div className="flex-1 border-t border-border" />
              {label ? (
                <span className="px-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  {label}
                </span>
              ) : null}
              {label ? <div className="flex-1 border-t border-border" /> : null}
            </div>
          ) : null}

          {variant === "dots" ? (
            <div className="relative flex items-center justify-center gap-2">
              {label ? (
                <>
                  <div className="flex items-center gap-1.5">
                    <span className="h-1 w-1 rounded-full bg-border" />
                    <span className="h-1 w-1 rounded-full bg-border" />
                    <span className="h-1 w-1 rounded-full bg-border" />
                  </div>
                  <span className="px-3 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                    {label}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="h-1 w-1 rounded-full bg-border" />
                    <span className="h-1 w-1 rounded-full bg-border" />
                    <span className="h-1 w-1 rounded-full bg-border" />
                  </div>
                </>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="h-1 w-1 rounded-full bg-border" />
                  <span className="h-1 w-1 rounded-full bg-border" />
                  <span className="h-1 w-1 rounded-full bg-border" />
                </div>
              )}
            </div>
          ) : null}

          {variant === "gradient" ? (
            <div className="relative flex items-center">
              <div className="h-px flex-1 bg-linear-to-r from-transparent via-border to-transparent" />
              {label ? (
                <span className="px-4 text-xs uppercase tracking-[0.18em] text-muted-foreground">
                  {label}
                </span>
              ) : null}
              {label ? (
                <div className="h-px flex-1 bg-linear-to-r from-transparent via-border to-transparent" />
              ) : null}
            </div>
          ) : null}
        </div>
      </section>
    </InViewLift>
  );
}
