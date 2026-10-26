import { Button } from "@/components/ui/button";
import SmartLink from "@/components/ui/smart-link";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import Image from "next/image";

export type MethodStepItem = {
  id: string;
  title: string;
  description: string;
  metric?: string;
};

type Method1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  steps?: MethodStepItem[];
  ctaLabel?: string;
  ctaHref?: string;
  imageSrc?: string;
  imageAlt?: string;
  imageObjectFit?: "cover" | "contain" | "fill" | string;
  imageObjectPosition?: string;
};

const IMAGE_FIT_CLASS_MAP = {
  cover: "object-cover",
  contain: "object-contain",
  fill: "object-fill",
} as const;

export default function Method1({
  label,
  title,
  subtitle,
  steps,
  ctaLabel,
  ctaHref,
  imageSrc,
  imageAlt,
  imageObjectFit,
  imageObjectPosition,
}: Method1Props) {
  const safeSteps = Array.isArray(steps) ? steps : [];
  const imageFitClass =
    IMAGE_FIT_CLASS_MAP[imageObjectFit as keyof typeof IMAGE_FIT_CLASS_MAP] ??
    IMAGE_FIT_CLASS_MAP.cover;

  return (
    <InViewLift delayMs={30}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto grid w-full max-w-6xl gap-8 overflow-hidden rounded-4xl border border-border bg-card p-5 shadow-sm md:grid-cols-[0.92fr_1.08fr] md:p-8">
          <InViewLift delayMs={90}>
            <article className="relative flex h-full flex-col space-y-5">
              {label ? (
                <div className="inline-flex rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
                  {label}
                </div>
              ) : null}
              {title ? (
                <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">
                  {title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="max-w-xl text-sm leading-7 text-muted-foreground md:text-base">
                  {subtitle}
                </p>
              ) : null}
              {ctaLabel?.trim() && ctaHref?.trim() ? (
                <Button asChild className="rounded-full px-6">
                  <SmartLink href={ctaHref}>{ctaLabel}</SmartLink>
                </Button>
              ) : null}

              {imageSrc ? (
                <div className="relative mt-1 min-h-[220px] flex-1 overflow-hidden rounded-[1.6rem] border border-border bg-background/60">
                  <Image
                    src={imageSrc}
                    alt={imageAlt ?? ""}
                    fill
                    sizes="(max-width: 768px) 100vw, 45vw"
                    className={imageFitClass}
                    style={{ objectPosition: imageObjectPosition ?? "center center" }}
                  />
                </div>
              ) : null}
            </article>
          </InViewLift>

          <article className="space-y-3">
            {safeSteps.map((step, index) => (
              <InViewLift key={step.id} delayMs={130 + index * 70}>
                <div className="group rounded-[1.6rem] border border-border bg-background p-5 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-md">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-primary/20 bg-primary/10 text-sm font-semibold text-primary">
                        {String(index + 1).padStart(2, "0")}
                      </div>
                      <p className="text-base font-semibold tracking-tight text-foreground">
                        {step.title}
                      </p>
                    </div>
                    {step.metric ? (
                      <span className="rounded-full border border-border bg-secondary px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
                        {step.metric}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-4 pl-14 text-sm leading-6 text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </InViewLift>
            ))}
          </article>
        </div>
      </section>
    </InViewLift>
  );
}
