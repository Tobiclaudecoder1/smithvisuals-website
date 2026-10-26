"use client";

import Image from "next/image";
import SmartLink from "@/components/ui/smart-link";
import { Button } from "@/components/ui/button";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import { CheckCircle2 } from "lucide-react";
import type { CSSProperties } from "react";

export type CoachIntroBadge = {
  id: string;
  text: string;
  subtext?: string;
  position: "top-right" | "bottom-left" | "bottom-right";
};

export type SocialProofAvatar = {
  id: string;
  src: string;
  alt?: string;
  objectFit?: "cover" | "contain" | "fill";
};

export type CoachIntro1Props = {
  label?: string;
  title?: string | string[];
  subtitle?: string;
  description?: string;
  highlights?: string[];
  features?: string[];
  imageSrc?: string;
  imageAlt?: string;
  imageObjectFit?: "cover" | "contain" | "fill";
  imageObjectPosition?: string;
  badges?: CoachIntroBadge[];
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  socialProofCount?: string;
  socialProofLabel?: string;
  socialProofAvatars?: SocialProofAvatar[];
  /** Max width of the image column on mobile (e.g. "280px", "100%", "320px") */
  imageMaxWidthMobile?: string;
  /** Max width of the image column on desktop (e.g. "none", "400px", "100%") */
  imageMaxWidthDesktop?: string;
};

const BADGE_POSITION_CLASSES: Record<CoachIntroBadge["position"], string> = {
  "top-right": "top-4 right-4",
  "bottom-left": "bottom-4 left-4",
  "bottom-right": "bottom-4 right-4",
};

const OBJECT_FIT_CLASSES: Record<string, string> = {
  cover: "object-cover",
  contain: "object-contain",
  fill: "object-fill",
};

export default function CoachIntro1({
  label,
  title,
  subtitle,
  description,
  highlights,
  features,
  imageSrc,
  imageAlt = "",
  imageObjectFit = "cover",
  imageObjectPosition = "center center",
  badges,
  primaryCtaLabel,
  primaryCtaHref,
  secondaryCtaLabel,
  secondaryCtaHref,
  socialProofCount,
  socialProofLabel,
  socialProofAvatars,
  imageMaxWidthMobile = "320px",
  imageMaxWidthDesktop = "none",
}: CoachIntro1Props) {
  const avatars = Array.isArray(socialProofAvatars) && socialProofAvatars.length > 0
    ? socialProofAvatars
    : [];
  const badgeList = Array.isArray(badges) ? badges : [];

  return (
    <InViewLift delayMs={70}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto grid w-full max-w-6xl gap-10 md:grid-cols-[1.1fr_0.9fr] md:gap-14 md:items-center">
          {/* Text column */}
          <InViewLift delayMs={110}>
            <div className="flex flex-col">
              {label ? <p className="text-xs uppercase tracking-[0.24em] text-primary">{label}</p> : null}
              {title ? (
                <h2 className="mt-3 text-balance text-4xl font-semibold tracking-tight md:text-5xl lg:text-6xl">
                  {Array.isArray(title)
                    ? title.map((line, i) => (
                        <span key={i} className="block">
                          {line}
                        </span>
                      ))
                    : title}
                </h2>
              ) : null}
              {subtitle ? (
                <p className="mt-4 text-base font-medium leading-7 text-foreground md:text-lg">
                  {subtitle}
                </p>
              ) : null}
              {description && (
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  {description}
                </p>
              )}

              {Array.isArray(highlights) && highlights.length > 0 && (
                <div className="mt-6 space-y-2">
                  {highlights.map((item, i) => (
                    <div
                      key={i}
                      className="flex items-center gap-3 rounded-lg border border-border/60 bg-card/60 px-4 py-3 backdrop-blur-sm"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                      <span className="text-sm font-medium text-foreground">{item}</span>
                    </div>
                  ))}
                </div>
              )}

              {Array.isArray(features) && features.length > 0 && (
                <ul className="mt-6 space-y-2.5">
                  {features.map((feature, i) => (
                    <li key={i} className="flex items-center gap-2.5 text-sm text-foreground">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" />
                      {feature}
                    </li>
                  ))}
                </ul>
              )}

              {(primaryCtaLabel?.trim() && primaryCtaHref?.trim()) || (secondaryCtaLabel?.trim() && secondaryCtaHref?.trim()) ? (
                <div className="mt-8 flex flex-wrap gap-3">
                  {primaryCtaLabel?.trim() && primaryCtaHref?.trim() ? (
                    <Button asChild size="lg">
                      <SmartLink href={primaryCtaHref}>{primaryCtaLabel}</SmartLink>
                    </Button>
                  ) : null}
                  {secondaryCtaLabel?.trim() && secondaryCtaHref?.trim() ? (
                    <Button asChild variant="outline" size="lg">
                      <SmartLink href={secondaryCtaHref}>{secondaryCtaLabel}</SmartLink>
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {avatars.length > 0 && socialProofCount ? (
              <div className="mt-8 flex items-center gap-3 border-t border-border/60 pt-6">
                <div className="flex -space-x-2.5">
                  {avatars.map((avatar) => (
                    <div
                      key={avatar.id}
                      className="h-9 w-9 overflow-hidden rounded-full border-2 border-background bg-secondary"
                    >
                      {avatar.src ? (
                        <Image
                          src={avatar.src}
                          alt={avatar.alt || ""}
                          width={36}
                          height={36}
                          className={`h-full w-full ${OBJECT_FIT_CLASSES[avatar.objectFit || "cover"] || "object-cover"}`}
                        />
                      ) : (
                        <div className="h-full w-full bg-secondary" />
                      )}
                    </div>
                  ))}
                </div>
                <p className="text-sm font-medium leading-none">
                  <span className="text-primary">{socialProofCount}</span>{" "}
                  {socialProofLabel}
                </p>
              </div>
              ) : null}
            </div>
          </InViewLift>

          {/* Image column */}
          {imageSrc ? (
          <InViewLift delayMs={180}>
            <div
              className="relative mx-auto w-full max-w-(--ci-img-mobile) md:max-w-(--ci-img-desktop)"
              style={
                {
                  "--ci-img-mobile": imageMaxWidthMobile,
                  "--ci-img-desktop": imageMaxWidthDesktop,
                } as CSSProperties
              }
            >
              <div className="relative aspect-3/4 w-full overflow-hidden rounded-3xl border border-border/70 bg-secondary/30">
                <Image
                  src={imageSrc}
                  alt={imageAlt}
                  fill
                  className={`${OBJECT_FIT_CLASSES[imageObjectFit] || "object-cover"}`}
                  style={{ objectPosition: imageObjectPosition }}
                />
                <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/30 via-transparent to-transparent" />
              </div>

              {badgeList.map((badge) => (
                <div
                  key={badge.id}
                  className={`absolute ${BADGE_POSITION_CLASSES[badge.position]} z-10 rounded-xl border border-border/80 bg-background/90 px-3 py-2 shadow-lg backdrop-blur-sm`}
                >
                  {badge.subtext && (
                    <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      {badge.subtext}
                    </p>
                  )}
                  <p className="text-xs font-semibold leading-tight text-foreground">
                    {badge.text}
                  </p>
                </div>
              ))}
            </div>
          </InViewLift>
          ) : null}
        </div>
      </section>
    </InViewLift>
  );
}
