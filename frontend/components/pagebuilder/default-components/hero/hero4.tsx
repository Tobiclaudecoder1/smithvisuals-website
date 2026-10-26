import SmartLink from "@/components/ui/smart-link";
import HeroWrapper from "./heroWrapper";
import { Button } from "@/components/ui/button";

export type Hero4Stat = {
  id: string;
  value: string;
  label: string;
};

export type Hero4Props = {
  id?: string;
  label?: string;
  title?: string;
  subtitle?: string;
  stats?: Hero4Stat[];
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
};

export default function Hero4({
  id,
  label,
  title,
  subtitle,
  stats,
  primaryCtaLabel,
  primaryCtaHref,
  secondaryCtaLabel,
  secondaryCtaHref,
}: Hero4Props) {
  const safeStats = Array.isArray(stats) ? stats : [];

  return (
    <HeroWrapper
      id={id}
      fullViewport
      className="bg-[radial-gradient(circle_at_25%_20%,rgba(239,68,68,0.18),transparent_42%),radial-gradient(circle_at_80%_80%,rgba(56,189,248,0.2),transparent_40%),#020617] text-white"
      contentClassName="text-center"
    >
      <div className="relative z-10 mx-auto w-full max-w-5xl space-y-7">
        {label ? (
          <p className="text-xs uppercase tracking-[0.34em] text-cyan-300">{label}</p>
        ) : null}
        {title ? (
          <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-7xl">
            {title}
          </h1>
        ) : null}
        {subtitle ? (
          <p className="mx-auto max-w-2xl text-sm text-white/85 md:text-base">{subtitle}</p>
        ) : null}

        {safeStats.length > 0 && (
          <div className="grid gap-2 rounded-2xl border border-white/15 bg-white/5 p-3 backdrop-blur md:grid-cols-3">
            {safeStats.map((item) => (
              <article key={item.id} className="rounded-xl border border-white/10 bg-black/20 p-3">
                <p className="text-2xl font-semibold">{item.value}</p>
                <p className="text-xs uppercase tracking-[0.18em] text-white/70">{item.label}</p>
              </article>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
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
    </HeroWrapper>
  );
}
