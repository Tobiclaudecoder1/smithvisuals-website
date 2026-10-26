import SmartLink from "@/components/ui/smart-link";
import Image from "next/image";
import HeroWrapper from "./heroWrapper";
import { Button } from "@/components/ui/button";

export type Hero3Props = {
  id?: string;
  badge?: string;
  title?: string;
  subtitle?: string;
  backgroundImageSrc?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
};

export default function Hero3({
  id,
  badge,
  title,
  subtitle,
  backgroundImageSrc,
  primaryCtaLabel,
  primaryCtaHref,
  secondaryCtaLabel,
  secondaryCtaHref,
}: Hero3Props) {
  return (
    <HeroWrapper
      id={id}
      fullViewport
      className="bg-[#070a12] text-white"
      contentClassName="text-center"
    >
      {backgroundImageSrc ? (
        <>
          <Image
            src={backgroundImageSrc}
            alt="Hero background"
            fill
            className="object-cover opacity-35"
            priority
          />
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_bottom,rgba(3,7,18,0.28),rgba(3,7,18,0.88))]" />
        </>
      ) : null}

      <div className="relative z-10 mx-auto w-full max-w-4xl space-y-6">
        {badge ? (
          <p className="text-xs uppercase tracking-[0.35em] text-red-300">{badge}</p>
        ) : null}
        {title ? (
          <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-7xl">
            {title}
          </h1>
        ) : null}
        {subtitle ? (
          <p className="mx-auto max-w-2xl text-sm uppercase tracking-[0.14em] text-white/85 md:text-base">
            {subtitle}
          </p>
        ) : null}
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
