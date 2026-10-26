import SmartLink from "@/components/ui/smart-link";
import { Button } from "@/components/ui/button";

export type CtaBannerGlass1Props = {
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

export default function CtaBannerGlass1({
  title,
  subtitle,
  ctaLabel,
  ctaHref,
}: CtaBannerGlass1Props) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-white/20 bg-linear-to-r from-foreground/95 via-foreground/85 to-foreground/95 p-8 text-background shadow-2xl">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,255,255,0.2),transparent_40%),radial-gradient(circle_at_80%_80%,rgba(255,255,255,0.15),transparent_35%)]" />
      <div className="relative z-10 flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          {title ? <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h2> : null}
          {subtitle ? <p className="text-sm text-background/80 md:text-base">{subtitle}</p> : null}
        </div>
        {ctaLabel && ctaHref ? (
          <Button asChild size="lg" variant="secondary" className="rounded-full">
            <SmartLink href={ctaHref}>{ctaLabel}</SmartLink>
          </Button>
        ) : null}
      </div>
    </section>
  );
}
