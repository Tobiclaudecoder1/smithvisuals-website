"use client";

import { Button } from "@/components/ui/button";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import Image from "next/image";
import SmartLink from "@/components/ui/smart-link";
import { Check } from "lucide-react";

type ImageTextSplit1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  body?: string;
  imageSrc?: string;
  imageAlt?: string;
  imagePosition?: "left" | "right";
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  features?: string[];
};

export default function ImageTextSplit1({
  label,
  title,
  subtitle,
  body,
  imageSrc,
  imageAlt,
  imagePosition,
  primaryCtaLabel,
  primaryCtaHref,
  features,
}: ImageTextSplit1Props) {
  const imgLeft = imagePosition === "left";

  const textColumn = (
    <InViewLift delayMs={120}>
      <article className="flex flex-col justify-center space-y-5">
        {label ? (
          <div className="inline-flex w-fit rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
            {label}
          </div>
        ) : null}
        {title ? (
          <h2 className="text-balance text-3xl font-semibold tracking-tight md:text-5xl">
            {title}
          </h2>
        ) : null}
        {subtitle ? (
          <p className="text-sm leading-7 text-muted-foreground md:text-base">
            {subtitle}
          </p>
        ) : null}
        {body ? (
          <p className="text-sm leading-7 text-muted-foreground md:text-base">
            {body}
          </p>
        ) : null}
        {Array.isArray(features) && features.length > 0 ? (
          <ul className="space-y-2 pt-2">
            {features.map((feature, index) => (
              <li key={index} className="flex items-center gap-2 text-sm text-foreground">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Check className="h-3 w-3" />
                </span>
                {feature}
              </li>
            ))}
          </ul>
        ) : null}
        {primaryCtaLabel?.trim() && primaryCtaHref?.trim() ? (
          <div className="pt-2">
            <Button asChild className="rounded-full px-6">
              <SmartLink href={primaryCtaHref}>{primaryCtaLabel}</SmartLink>
            </Button>
          </div>
        ) : null}
      </article>
    </InViewLift>
  );

  const imageColumn = imageSrc ? (
    <InViewLift delayMs={180}>
      <div className="relative aspect-4/3 w-full overflow-hidden rounded-2xl border border-border">
        <Image
          src={imageSrc}
          alt={imageAlt ?? ""}
          fill
          className="object-cover"
        />
      </div>
    </InViewLift>
  ) : null;

  return (
    <InViewLift delayMs={30}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto grid w-full max-w-6xl gap-8 md:grid-cols-2 md:items-center md:gap-12">
          {imgLeft ? (
            <>
              {imageColumn}
              {textColumn}
            </>
          ) : (
            <>
              {textColumn}
              {imageColumn}
            </>
          )}
        </div>
      </section>
    </InViewLift>
  );
}
