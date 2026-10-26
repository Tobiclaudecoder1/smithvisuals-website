import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";

type ContentBlock1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  alignment?: "left" | "center";
  maxWidth?: "sm" | "md" | "lg" | "xl";
};

const MAX_WIDTH_MAP = {
  sm: "max-w-2xl",
  md: "max-w-3xl",
  lg: "max-w-4xl",
  xl: "max-w-5xl",
} as const;

export default function ContentBlock1({
  label,
  title,
  subtitle,
  body,
  alignment,
  maxWidth,
}: ContentBlock1Props) {
  const align = alignment === "center" ? "text-center" : "text-left";
  const width = MAX_WIDTH_MAP[maxWidth ?? "lg"];

  return (
    <InViewLift delayMs={30}>
      <section className="px-4 py-14 md:py-20">
        <div className={`mx-auto w-full ${width} ${align}`}>
          <InViewLift delayMs={60}>
            <div className={`mb-6 space-y-3 ${alignment === "center" ? "mx-auto" : ""}`}>
              {label ? (
                <div className="inline-flex rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
                  {label}
                </div>
              ) : null}
              {title ? (
                <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">
                  {title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="text-sm leading-7 text-muted-foreground md:text-base">
                  {subtitle}
                </p>
              ) : null}
            </div>
          </InViewLift>

          {body ? (
            <InViewLift delayMs={120}>
              <div className="space-y-4">
                {body.split("\n").map((paragraph, index) =>
                  paragraph.trim() ? (
                    <p
                      key={index}
                      className="text-sm leading-7 text-muted-foreground md:text-base"
                    >
                      {paragraph}
                    </p>
                  ) : null
                )}
              </div>
            </InViewLift>
          ) : null}
        </div>
      </section>
    </InViewLift>
  );
}
