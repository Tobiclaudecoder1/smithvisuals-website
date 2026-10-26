import SmartLink from "@/components/ui/smart-link";
import { Button } from "@/components/ui/button";

export type AnimatedCtaWave1Props = {
  title?: string;
  text?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

export default function AnimatedCtaWave1({
  title,
  text,
  ctaLabel,
  ctaHref,
}: AnimatedCtaWave1Props) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-primary/20 bg-card px-6 py-12">
      <div className="pointer-events-none absolute -bottom-10 left-0 right-0 h-40 animate-[wave_7s_ease-in-out_infinite] bg-linear-to-r from-primary/20 via-primary/5 to-primary/20" />
      <div className="pointer-events-none absolute -bottom-16 left-0 right-0 h-40 animate-[wave_9s_ease-in-out_infinite_reverse] bg-linear-to-r from-primary/10 via-transparent to-primary/10" />
      <div className="relative z-10 mx-auto max-w-3xl space-y-3 text-center">
        {title ? <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2> : null}
        {text ? <p className="text-sm text-muted-foreground">{text}</p> : null}
        {ctaLabel && ctaHref ? (
          <Button asChild size="lg" className="rounded-full">
            <SmartLink href={ctaHref}>{ctaLabel}</SmartLink>
          </Button>
        ) : null}
      </div>
      <style>{`@keyframes wave { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-14px); } }`}</style>
    </section>
  );
}
