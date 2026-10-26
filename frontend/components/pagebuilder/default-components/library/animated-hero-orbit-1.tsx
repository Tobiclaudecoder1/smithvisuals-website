import SmartLink from "@/components/ui/smart-link";
import { Button } from "@/components/ui/button";

export type AnimatedHeroOrbit1Props = {
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

export default function AnimatedHeroOrbit1({
  title,
  subtitle,
  ctaLabel,
  ctaHref,
}: AnimatedHeroOrbit1Props) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border/70 bg-[#05070d] px-6 py-16 text-white md:px-10">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-80 w-80 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/20 animate-[spin_18s_linear_infinite]" />
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-52 w-52 -translate-x-1/2 -translate-y-1/2 rounded-full border border-red-400/30 animate-[spin_12s_linear_infinite_reverse]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(255,255,255,0.2),transparent_40%),radial-gradient(circle_at_78%_74%,rgba(255,60,60,0.22),transparent_35%)]" />
      <div className="relative z-10 mx-auto max-w-3xl space-y-5 text-center animate-in fade-in-0 slide-in-from-bottom-8 duration-700">
        <p className="text-xs uppercase tracking-[0.4em] text-red-300">Animated Hero</p>
        {title ? <h2 className="text-4xl font-semibold tracking-tight md:text-6xl">{title}</h2> : null}
        {subtitle ? <p className="text-sm text-white/80 md:text-base">{subtitle}</p> : null}
        {ctaLabel && ctaHref ? (
          <Button asChild className="rounded-full bg-red-500 hover:bg-red-400">
            <SmartLink href={ctaHref}>{ctaLabel}</SmartLink>
          </Button>
        ) : null}
      </div>
    </section>
  );
}
