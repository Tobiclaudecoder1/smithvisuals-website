import SmartLink from "@/components/ui/smart-link";
import HeroWrapper from "./heroWrapper";
import { Button } from "@/components/ui/button";

export type Hero2Highlight = {
  id: string;
  title: string;
  text: string;
};

export type Hero2Props = {
  id?: string;
  label?: string;
  title?: string;
  subtitle?: string;
  highlights?: Hero2Highlight[];
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
};

export default function Hero2({
  id,
  label,
  title,
  subtitle,
  highlights,
  primaryCtaLabel,
  primaryCtaHref,
  secondaryCtaLabel,
  secondaryCtaHref,
}: Hero2Props) {
  return (
    <HeroWrapper id={id} className="bg-background text-foreground">
      <div className="space-y-10">
        <div className="max-w-2xl space-y-4">
          {label ? (
            <p className="text-xs uppercase tracking-[0.35em] text-primary">{label}</p>
          ) : null}
          {title ? (
            <h2 className="text-3xl font-semibold tracking-tight md:text-5xl">{title}</h2>
          ) : null}
          {subtitle ? (
            <p className="text-base text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>

        {(Array.isArray(highlights) ? highlights : []).length > 0 && (
          <div className="grid gap-4 md:grid-cols-3">
            {(Array.isArray(highlights) ? highlights : []).map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-border bg-card p-5 backdrop-blur-sm"
              >
                <h3 className="text-xl font-medium text-primary">{item.title}</h3>
                <p className="mt-3 text-sm text-muted-foreground">{item.text}</p>
              </article>
            ))}
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          {primaryCtaLabel?.trim() && primaryCtaHref?.trim() ? (
            <Button asChild>
              <SmartLink href={primaryCtaHref}>{primaryCtaLabel}</SmartLink>
            </Button>
          ) : null}
          {secondaryCtaLabel?.trim() && secondaryCtaHref?.trim() ? (
            <Button variant="outline" asChild>
              <SmartLink href={secondaryCtaHref}>{secondaryCtaLabel}</SmartLink>
            </Button>
          ) : null}
        </div>
      </div>
    </HeroWrapper>
  );
}
