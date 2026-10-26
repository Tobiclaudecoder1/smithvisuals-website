import SmartLink from "@/components/ui/smart-link";
import Image from "next/image";
import HeroWrapper from "./heroWrapper";
import { Button } from "@/components/ui/button";

export type Hero6Props = {
  id?: string;
  pretitle?: string;
  title?: string;
  subtitle?: string;
  panelTitle?: string;
  panelText?: string;
  panelImageSrc?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
};

export default function Hero6({
  id,
  pretitle,
  title,
  subtitle,
  panelTitle,
  panelText,
  panelImageSrc,
  primaryCtaLabel,
  primaryCtaHref,
}: Hero6Props) {
  return (
    <HeroWrapper
      id={id}
      fullViewport
      className="bg-[#030712] text-white"
      contentClassName="text-left"
    >
      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-6 md:grid-cols-2">
        <div className="space-y-6">
          {pretitle ? (
            <p className="text-xs uppercase tracking-[0.34em] text-red-300">{pretitle}</p>
          ) : null}
          {title ? (
            <h1 className="text-balance text-4xl font-semibold tracking-tight md:text-7xl">
              {title}
            </h1>
          ) : null}
          {subtitle ? (
            <p className="max-w-xl text-sm text-white/85 md:text-base">{subtitle}</p>
          ) : null}
          {primaryCtaLabel?.trim() && primaryCtaHref?.trim() ? (
            <Button asChild>
              <SmartLink href={primaryCtaHref}>{primaryCtaLabel}</SmartLink>
            </Button>
          ) : null}
        </div>

        {(panelImageSrc || panelTitle || panelText) ? (
          <article className="overflow-hidden rounded-2xl border border-white/15 bg-white/5 backdrop-blur">
            {panelImageSrc ? (
              <div className="relative h-56 w-full">
                <Image
                  src={panelImageSrc}
                  alt={panelTitle ?? ""}
                  fill
                  className="object-cover"
                />
              </div>
            ) : null}
            {(panelTitle || panelText) ? (
              <div className="space-y-2 p-4">
                {panelTitle ? (
                  <p className="text-sm uppercase tracking-[0.18em] text-red-200">{panelTitle}</p>
                ) : null}
                {panelText ? (
                  <p className="text-sm text-white/85">{panelText}</p>
                ) : null}
              </div>
            ) : null}
          </article>
        ) : null}
      </div>
    </HeroWrapper>
  );
}
