"use client";

import Image from "next/image";
import SmartLink from "@/components/ui/smart-link";
import Hero1GlowTrail from "./hero1-glow-trail";
import HeroWrapper from "./heroWrapper";
import Hero1VideoBackground, {
  type Hero1BackgroundMediaType,
} from "./hero1-video-background";
import { Button } from "@/components/ui/button";
import ContactFormView1, {
  type ContactFormView1Theme,
} from "@/components/pagebuilder/default-components/contact-form-view-1";
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";

export type Hero1WithFormProps = {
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
  formKey?: string;
  formTheme?: ContactFormView1Theme;
  formEnableMultiStep?: boolean;
  formFieldsPerStep?: number;
  formMultiStepMinFields?: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function easeOutCubic(value: number) {
  const x = clamp(value, 0, 1);
  return 1 - (1 - x) ** 3;
}

function easeInOutCubic(value: number) {
  const x = clamp(value, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - ((-2 * x + 2) ** 3) / 2;
}

function buildRandomSchedule(length: number, seed: number) {
  if (length <= 0) return [] as number[];

  let value = seed >>> 0;
  const weights = Array.from({ length }, () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    const random01 = value / 4294967296;
    return 0.45 + random01 * 1.25;
  });

  const total = weights.reduce((sum, weight) => sum + weight, 0);
  let cumulative = 0;

  return weights.map((weight) => {
    cumulative += weight;
    return cumulative / total;
  });
}

function completedSteps(schedule: number[], progress: number) {
  let count = 0;
  while (count < schedule.length && schedule[count] <= progress) {
    count += 1;
  }
  return count;
}

function deleteByProgress(text: string, schedule: number[], progress: number) {
  if (!text) return "";
  const removed = completedSteps(schedule, progress);
  const visibleCount = Math.max(0, text.length - removed);
  return text.slice(0, visibleCount);
}

function typeByProgress(text: string, schedule: number[], progress: number) {
  if (!text) return "";
  const typed = completedSteps(schedule, progress);
  return text.slice(0, typed);
}

export default function Hero1WithForm({
  id = "home",
  logoSrc,
  logoAlt = "",
  eyebrow = "",
  titleLine1 = "",
  titleLine2 = "",
  subtitle = "",
  primaryCtaLabel,
  primaryCtaHref,
  secondaryCtaLabel,
  secondaryCtaHref,
  scrollEyebrow = "",
  scrollTitleLine1 = "",
  scrollTitleLine2 = "",
  scrollSubtitle = "",
  scrollCtaLabel: _scrollCtaLabel,
  scrollCtaHref: _scrollCtaHref,
  backgroundMediaSrc,
  backgroundMediaType = "auto",
  backgroundMediaAlt = "Hero background",
  backgroundPosterSrc,
  formKey = "hero_contact_quick",
  formTheme = "hero",
  formEnableMultiStep = true,
  formFieldsPerStep = 6,
  formMultiStepMinFields = 10,
}: Hero1WithFormProps) {
  const sceneRef = useRef<HTMLDivElement | null>(null);
  const logoRef = useRef<HTMLDivElement | null>(null);
  const logoStartCenterRef = useRef<{ x: number; y: number } | null>(null);
  const timelineStepRef = useRef(0);
  const [timelineStep, setTimelineStep] = useState(0);

  const timing = useMemo(
    () => ({
      oldEyebrow: buildRandomSchedule(eyebrow.length, 11),
      oldTitle1: buildRandomSchedule(titleLine1.length, 17),
      oldTitle2: buildRandomSchedule(titleLine2.length, 23),
      oldSubtitle: buildRandomSchedule(subtitle.length, 29),
      newEyebrow: buildRandomSchedule(scrollEyebrow.length, 31),
      newTitle1: buildRandomSchedule(scrollTitleLine1.length, 37),
      newTitle2: buildRandomSchedule(scrollTitleLine2.length, 41),
      newSubtitle: buildRandomSchedule(scrollSubtitle.length, 47),
    }),
    [
      eyebrow,
      titleLine1,
      titleLine2,
      subtitle,
      scrollEyebrow,
      scrollTitleLine1,
      scrollTitleLine2,
      scrollSubtitle,
    ],
  );

  useEffect(() => {
    const node = sceneRef.current;
    if (!node) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    let rafId = 0;

    const updateProgress = () => {
      rafId = 0;

      const viewportWidth = window.innerWidth || 1;
      const viewportHeight = window.innerHeight || 1;
      const rect = node.getBoundingClientRect();
      const totalScrollDistance = Math.max(1, node.offsetHeight - viewportHeight);
      const progress = clamp(-rect.top / totalScrollDistance, 0, 1);
      const timelineProgress = clamp(progress / 0.82, 0, 1);
      const logoProgress = clamp(timelineProgress / 0.36, 0, 1);
      const nextStep = Math.round(timelineProgress * 200);
      const isDesktop = viewportWidth >= 1024;
      const baseLogoSize = viewportWidth >= 768 ? 96 : 80;
      const finalLogoScale = isDesktop ? 0.44 : 0.48;
      const finalLogoSize = baseLogoSize * finalLogoScale;
      const cornerRight = isDesktop ? 26 : 14;
      const cornerTop = isDesktop ? 22 : 14;
      const logoNode = logoRef.current;

      if (logoNode && (!logoStartCenterRef.current || progress < 0.02)) {
        const logoRect = logoNode.getBoundingClientRect();
        logoStartCenterRef.current = {
          x: logoRect.left + logoRect.width / 2,
          y: logoRect.top + logoRect.height / 2,
        };
      }

      const startCenter = logoStartCenterRef.current ?? {
        x: viewportWidth / 2,
        y: viewportHeight / 2,
      };
      const logoShiftX =
        viewportWidth - cornerRight - finalLogoSize / 2 - startCenter.x;
      const logoShiftY = cornerTop + finalLogoSize / 2 - startCenter.y;

      node.style.setProperty("--hero-logo-progress", logoProgress.toFixed(4));
      node.style.setProperty("--hero-logo-shift-x", `${logoShiftX.toFixed(2)}px`);
      node.style.setProperty("--hero-logo-shift-y", `${logoShiftY.toFixed(2)}px`);
      node.style.setProperty("--hero-logo-final-scale", finalLogoScale.toFixed(4));

      if (nextStep !== timelineStepRef.current) {
        timelineStepRef.current = nextStep;
        setTimelineStep(nextStep);
      }
    };

    const onScrollOrResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize);

    return () => {
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const timelineProgress = timelineStep / 200;
  const easedTimeline = easeInOutCubic(timelineProgress);
  const logoProgress = clamp(timelineProgress / 0.36, 0, 1);
  const deleteProgress = easeOutCubic(timelineProgress / 0.38);
  const oldLayerFade = easeInOutCubic((timelineProgress - 0.24) / 0.18);
  const oldLayerBlur = oldLayerFade * 7;
  const oldLayerScale = 1 - oldLayerFade * 0.08;
  const oldLayerY = -44 * oldLayerFade;
  const typeProgress = easeOutCubic((timelineProgress - 0.34) / 0.4);
  const newLayerReveal = easeOutCubic((timelineProgress - 0.36) / 0.22);
  const newLayerFade = easeInOutCubic((timelineProgress - 0.9) / 0.08);
  const newLayerBlur = (1 - newLayerReveal) * 9 + newLayerFade * 5;
  const newLayerScale = 0.92 + newLayerReveal * 0.08 - newLayerFade * 0.03;
  const newLayerY = (1 - newLayerReveal) * 34 - newLayerFade * 14;
  const buttonRevealRaw = easeOutCubic((timelineProgress - 0.92) / 0.08);
  const progressFill = Math.round(timelineProgress * 100);
  const overlayOpacity = 0.82 + easedTimeline * 0.18;
  const overlayShiftX = (easedTimeline - 0.5) * 28;
  const overlayShiftY = easedTimeline * 20;
  const logoHaloOpacity = 0.14 + logoProgress * 0.56;
  const logoHaloScale = 0.92 + logoProgress * 0.42;

  const oldEyebrowText = deleteByProgress(eyebrow, timing.oldEyebrow, deleteProgress);
  const oldTitleLine1Text = deleteByProgress(titleLine1, timing.oldTitle1, deleteProgress);
  const oldTitleLine2Text = deleteByProgress(titleLine2, timing.oldTitle2, deleteProgress);
  const oldSubtitleText = deleteByProgress(subtitle, timing.oldSubtitle, deleteProgress);
  const newEyebrowText = typeByProgress(scrollEyebrow, timing.newEyebrow, typeProgress);
  const newTitleLine1Text = typeByProgress(scrollTitleLine1, timing.newTitle1, typeProgress);
  const newTitleLine2Text = typeByProgress(scrollTitleLine2, timing.newTitle2, typeProgress);
  const newSubtitleText = typeByProgress(scrollSubtitle, timing.newSubtitle, typeProgress);
  const newTextOpacity = clamp(newLayerReveal * (1 - newLayerFade), 0, 1);
  const hasCompletedNewText =
    newEyebrowText.length === scrollEyebrow.length &&
    newTitleLine1Text.length === scrollTitleLine1.length &&
    newTitleLine2Text.length === scrollTitleLine2.length &&
    newSubtitleText.length === scrollSubtitle.length;
  const buttonReveal = hasCompletedNewText ? buttonRevealRaw : 0;

  const typingCursor =
    typeProgress > 0.04 && typeProgress < 0.98 ? (
      <span className="ml-1 inline-block h-[0.95em] w-[0.1em] animate-pulse bg-current align-[-0.08em]" />
    ) : null;

  return (
    <HeroWrapper
      id={id}
      fullViewport
      className="overflow-visible bg-[#05070d] text-white"
      contentClassName="items-start! justify-start! px-0! pt-0! pb-0! text-center"
    >
      <div
        ref={sceneRef}
        className="relative min-h-[155svh] w-full md:min-h-[170svh]"
        style={
          {
            ["--hero-logo-progress" as string]: 0,
            ["--hero-logo-shift-x" as string]: "0px",
            ["--hero-logo-shift-y" as string]: "0px",
            ["--hero-logo-final-scale" as string]: 0.44,
          } as CSSProperties
        }
      >
        <div className="sticky top-0 flex min-h-svh w-full items-center justify-center px-6 pb-14 pt-28 md:px-10 md:pt-32">
          <Hero1VideoBackground
            src={backgroundMediaSrc}
            type={backgroundMediaType}
            alt={backgroundMediaAlt}
            posterSrc={backgroundPosterSrc}
          />
          <Hero1GlowTrail />
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_20%,rgba(255,255,255,0.14),transparent_42%),radial-gradient(circle_at_80%_80%,rgba(255,40,40,0.16),transparent_36%),linear-gradient(to_bottom,rgba(2,6,23,0.24),rgba(2,6,23,0.85))]"
            style={{
              opacity: overlayOpacity,
              transform: `translate3d(${overlayShiftX}px, ${overlayShiftY}px, 0) scale(${1 + easedTimeline * 0.035})`,
            }}
          />

          <div
            className="relative z-10 w-full"
            style={{
              transform: `translate3d(0, ${-16 * easedTimeline}px, 0)`,
            }}
          >
            {logoSrc ? (
              <div
                ref={logoRef}
                className="pointer-events-none relative z-30 mx-auto mb-6 h-20 w-20 will-change-transform md:mb-7 md:h-24 md:w-24"
                style={{
                  transform:
                    "translate3d(calc(var(--hero-logo-progress) * var(--hero-logo-shift-x)), calc(var(--hero-logo-progress) * var(--hero-logo-shift-y)), 0) scale(calc(1 - (var(--hero-logo-progress) * (1 - var(--hero-logo-final-scale)))))",
                  transformOrigin: "center center",
                }}
              >
                <div
                  className="absolute inset-0 -z-10 rounded-full bg-red-500/60 blur-2xl"
                  style={{
                    opacity: logoHaloOpacity,
                    transform: `scale(${logoHaloScale})`,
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
            ) : (
              <div ref={logoRef} className="pointer-events-none relative z-30 mx-auto mb-6 h-20 w-20 md:mb-7 md:h-24 md:w-24" />
            )}

            <div className="relative mx-auto mt-3 max-w-4xl">
              <div
                className="space-y-7 will-change-transform"
                style={{
                  opacity: 1 - oldLayerFade,
                  transform: `translate3d(0, ${oldLayerY}px, 0) scale(${oldLayerScale})`,
                  filter: `blur(${oldLayerBlur}px)`,
                }}
              >
                <p className="text-xs uppercase tracking-[0.45em] text-red-400">
                  {oldEyebrowText || " "}
                </p>
                <h1 className="text-5xl font-semibold leading-none tracking-tight md:text-7xl">
                  {oldTitleLine1Text || " "}
                  <br />
                  {oldTitleLine2Text || " "}
                </h1>
                <p className="mx-auto max-w-2xl text-sm uppercase tracking-[0.2em] text-white/85 md:text-base">
                  {oldSubtitleText || " "}
                </p>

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

              <div
                className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-5 will-change-transform"
                style={{
                  opacity: newTextOpacity,
                  transform: `translate3d(0, ${newLayerY}px, 0) scale(${newLayerScale})`,
                  filter: `blur(${newLayerBlur}px)`,
                }}
              >
                <p className="text-xs uppercase tracking-[0.45em] text-red-300/90">
                  {newEyebrowText || " "}
                </p>
                <h2 className="text-4xl font-semibold leading-none tracking-tight text-white drop-shadow-[0_8px_28px_rgba(0,0,0,0.55)] md:text-6xl">
                  {newTitleLine1Text || " "}
                  <br />
                  {newTitleLine2Text || " "}
                  {typingCursor}
                </h2>
                <p className="mx-auto max-w-2xl text-sm uppercase tracking-[0.2em] text-white/90 md:text-base">
                  {newSubtitleText || " "}
                </p>
              </div>

              <div
                className="pointer-events-none absolute inset-x-3 bottom-2 z-30 md:inset-x-8 md:bottom-4 lg:inset-x-14 lg:bottom-6"
                style={{
                  opacity: buttonReveal,
                  transform: `translate3d(0, ${(1 - buttonReveal) * 52}px, 0) scale(${0.96 + buttonReveal * 0.04})`,
                }}
              >
                <div className="pointer-events-auto mx-auto w-full max-w-3xl rounded-2xl border border-white/20 bg-white/6 p-3 text-left shadow-[0_16px_48px_rgba(0,0,0,0.26)] backdrop-blur-2xl md:p-4">
                  <div className="max-h-[58svh] overflow-y-auto pr-1 md:max-h-[62svh]">
                    <ContactFormView1
                      formKey={formKey}
                      theme={formTheme}
                      enableMultiStep={formEnableMultiStep}
                      fieldsPerStep={formFieldsPerStep}
                      multiStepMinFields={formMultiStepMinFields}
                      cardClassName="border-transparent! bg-white/[0.07]! shadow-none!"
                      cardStyle={{ backgroundImage: "none" }}
                      fallbackTitle="Direkt im Hero anfragen"
                      fallbackDescription="Sichere dir dein Erstgespräch ohne Seitenwechsel."
                    />
                  </div>
                </div>
              </div>

            </div>
          </div>

          <div className="pointer-events-none absolute inset-x-5 bottom-1 z-40 md:inset-x-10 md:bottom-4 lg:bottom-6">
            <div className="mx-auto h-[2px] w-full max-w-xl overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full bg-linear-to-r from-red-400 via-orange-400 to-red-400"
                style={{
                  width: `${progressFill}%`,
                  transition: "width 130ms linear",
                }}
              />
            </div>
          </div>
        </div>
      </div>
    </HeroWrapper>
  );
}
