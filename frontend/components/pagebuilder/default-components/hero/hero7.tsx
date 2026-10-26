import SmartLink from "@/components/ui/smart-link";
import HeroWrapper from "./heroWrapper";
import { Button } from "@/components/ui/button";

export type Hero7Card = {
  id: string;
  title: string;
  text: string;
};

export type Hero7Props = {
  id?: string;
  badge?: string;
  title?: string;
  subtitle?: string;
  cards?: Hero7Card[];
  ctaLabel?: string;
  ctaHref?: string;
};

export default function Hero7({
  id,
  badge,
  title,
  subtitle,
  cards,
  ctaLabel,
  ctaHref,
}: Hero7Props) {
  const safeCards = Array.isArray(cards) ? cards : [];

  return (
    <HeroWrapper
      id={id}
      fullViewport
      className="bg-background text-foreground"
      contentClassName="text-center"
    >
      <div className="relative z-10 mx-auto w-full max-w-6xl space-y-8">
        <div className="space-y-4">
          {badge ? (
            <p className="text-xs uppercase tracking-[0.34em] text-primary">{badge}</p>
          ) : null}
          {title ? (
            <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-7xl">
              {title}
            </h1>
          ) : null}
          {subtitle ? (
            <p className="mx-auto max-w-2xl text-sm text-muted-foreground md:text-base">
              {subtitle}
            </p>
          ) : null}
          {ctaLabel?.trim() && ctaHref?.trim() ? (
            <Button asChild>
              <SmartLink href={ctaHref}>{ctaLabel}</SmartLink>
            </Button>
          ) : null}
        </div>

        {safeCards.length > 0 && (
          <div className="grid gap-3 md:grid-cols-3">
            {safeCards.map((item) => (
              <article key={item.id} className="rounded-xl border border-border bg-card p-4 text-left">
                <p className="text-sm font-semibold">{item.title}</p>
                <p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
              </article>
            ))}
          </div>
        )}
      </div>
    </HeroWrapper>
  );
}
