"use client";

import Image from "next/image";
import SmartLink from "@/components/ui/smart-link";
import Hero1GlowTrail from "./hero1-glow-trail";
import HeroWrapper from "./heroWrapper";
import Hero1VideoBackground, {
  type Hero1BackgroundMediaType,
} from "./hero1-video-background";
import { Button } from "@/components/ui/button";
import { type CSSProperties } from "react";

export type Hero1Props = {
  id?: string;
  logoSrc?: string;
  logoAlt?: string;
  eyebrow?: string;
  titleLine1?: string;
  titleLine2?: string;
  subtitle?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  scrollEyebrow?: string;
  scrollTitleLine1?: string;
  scrollTitleLine2?: string;
  scrollSubtitle?: string;
  scrollCtaLabel?: string;
  scrollCtaHref?: string;
  backgroundMediaSrc?: string;
  backgroundMediaType?: Hero1BackgroundMediaType;
  backgroundMediaAlt?: string;
  backgroundPosterSrc?: string;
  backgroundMediaObjectPosition?: string;
};

export default function Hero1({
  id = "home",
  logoSrc,
  logoAlt = "",
  eyebrow,
  titleLine1,
  titleLine2,
  primaryCtaLabel,
  primaryCtaHref,
  secondaryCtaLabel,
  secondaryCtaHref,
  backgroundMediaSrc,
  backgroundMediaType = "auto",
  backgroundMediaAlt = "Hero background",
  backgroundPosterSrc,
  backgroundMediaObjectPosition = "center center",
}: Hero1Props) {
  return (
    <HeroWrapper
      id={id}
      fullViewport
      className="overflow-visible bg-[#05070d] text-white"
      contentClassName="items-start! justify-start! px-0! pt-0! pb-0! text-center"
    >
      <div
        className="relative min-h-svh w-full"
        style={
          {
            ["--hero-logo-progress" as string]: 0,
            ["--hero-logo-shift-x" as string]: "0px",
            ["--hero-logo-shift-y" as string]: "0px",
            ["--hero-logo-final-scale" as string]: 1,
          } as CSSProperties
        }
      >
        <div className="sticky top-0 flex min-h-svh w-full items-center justify-center px-6 pb-14 pt-28 md:px-10 md:pt-32">
          <Hero1VideoBackground
            src={backgroundMediaSrc}
            type={backgroundMediaType}
            alt={backgroundMediaAlt}
            posterSrc={backgroundPosterSrc}
            objectPosition={backgroundMediaObjectPosition}
          />
          <Hero1GlowTrail />
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(255,255,255,0.14),transparent_42%),radial-gradient(circle_at_80%_80%,rgba(255,40,40,0.16),transparent_36%),linear-gradient(to_bottom,rgba(2,6,23,0.24),rgba(2,6,23,0.85))]"
            style={{
              opacity: 0.9,
            }}
          />

          <div className="relative z-10 w-full">
            {logoSrc ? (
              <div
                className="pointer-events-none relative z-30 mx-auto mb-6 h-20 w-20 will-change-transform md:mb-7 md:h-24 md:w-24"
              >
                <div
                  className="absolute inset-0 -z-10 rounded-full bg-red-500/60 blur-2xl"
                  style={{
                    opacity: 0.4,
                    transform: "scale(1.1)",
                  }}
                />
                <Image
                  src={logoSrc}
                  alt={logoAlt}
                  width={96}
                  height={96}
                  className="h-full w-full object-contain"
                  priority
                />
              </div>
            ) : null}

            <div className="relative mx-auto mt-3 max-w-4xl">
              <div className="space-y-7">
                {eyebrow ? (
                  <p className="text-xs uppercase tracking-[0.45em] text-red-400">
                    {eyebrow}
                  </p>
                ) : null}
                {(titleLine1 || titleLine2) ? (
                  <h1 className="text-5xl font-semibold leading-none tracking-tight md:text-7xl">
                    {titleLine1}
                    {titleLine2 ? <><br />{titleLine2}</> : null}
                  </h1>
                ) : null}
                {(primaryCtaLabel?.trim() && primaryCtaHref?.trim()) || (secondaryCtaLabel?.trim() && secondaryCtaHref?.trim()) ? (
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    {primaryCtaLabel?.trim() && primaryCtaHref?.trim() ? (
                      <Button asChild>
                        <SmartLink href={primaryCtaHref}>{primaryCtaLabel}</SmartLink>
                      </Button>
                    ) : null}
                    {secondaryCtaLabel?.trim() && secondaryCtaHref?.trim() ? (
                      <Button asChild variant="destructive">
                        <SmartLink href={secondaryCtaHref}>{secondaryCtaLabel}</SmartLink>
                      </Button>
                    ) : null}
                  </div>
                ) : null}

              </div>
            </div>
          </div>
        </div>
      </div>
    </HeroWrapper>
  );
}
