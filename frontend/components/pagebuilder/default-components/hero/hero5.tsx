import SmartLink from "@/components/ui/smart-link";
import HeroWrapper from "./heroWrapper";
import { Button } from "@/components/ui/button";

export type Hero5Props = {
  id?: string;
  label?: string;
  title?: string;
  subtitle?: string;
  bullets?: string[];
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
};

export default function Hero5({
  id,
  label,
  title,
  subtitle,
  bullets,
  primaryCtaLabel,
  primaryCtaHref,
  secondaryCtaLabel,
  secondaryCtaHref,
}: Hero5Props) {
  const safeBullets = Array.isArray(bullets) ? bullets : [];

  return (
    <HeroWrapper
      id={id}
      fullViewport
      className="bg-background text-foreground"
      contentClassName="text-left"
    >
      <div className="relative z-10 mx-auto grid w-full max-w-6xl gap-8 md:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-6">
          {label ? (
            <p className="text-xs uppercase tracking-[0.3em] text-primary">{label}</p>
          ) : null}
          {title ? (
            <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-7xl">
              {title}
            </h1>
          ) : null}
          {subtitle ? (
            <p className="max-w-xl text-sm text-muted-foreground md:text-base">{subtitle}</p>
          ) : null}
          <div className="flex flex-wrap gap-3">
            {primaryCtaLabel?.trim() && primaryCtaHref?.trim() ? (
              <Button asChild>
                <SmartLink href={primaryCtaHref}>{primaryCtaLabel}</SmartLink>
              </Button>
            ) : null}
            {secondaryCtaLabel?.trim() && secondaryCtaHref?.trim() ? (
              <Button asChild variant="outline">
                <SmartLink href={secondaryCtaHref}>{secondaryCtaLabel}</SmartLink>
              </Button>
            ) : null}
          </div>
        </div>

        {safeBullets.length > 0 && (
          <div className="space-y-2 rounded-2xl border border-border bg-card p-4">
            {safeBullets.map((item) => (
              <div
                key={item}
                className="rounded-xl border border-border/70 bg-background/80 px-3 py-3 text-sm"
              >
                {item}
              </div>
            ))}
          </div>
        )}
      </div>
    </HeroWrapper>
  );
}
