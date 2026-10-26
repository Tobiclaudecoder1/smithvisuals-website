"use client";

import { Button } from "@/components/ui/button";
import InViewLift from "@/components/pagebuilder/default-components/shared/in-view-lift";
import SmartLink from "@/components/ui/smart-link";
import { useEffect, useState, useSyncExternalStore } from "react";

type CountdownTimer1Props = {
  label?: string;
  title?: string;
  subtitle?: string;
  targetDate?: string;
  expiredMessage?: string;
  ctaLabel?: string;
  ctaHref?: string;
};

type TimeLeft = {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

const emptySubscribe = () => () => {};

function calculateTimeLeft(target: Date): TimeLeft | null {
  const diff = target.getTime() - Date.now();
  if (diff <= 0) return null;

  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
  };
}

function TimeBox({ value, label }: { value: number; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-card text-2xl font-semibold tabular-nums text-foreground shadow-sm md:h-20 md:w-20 md:text-3xl">
        {String(value).padStart(2, "0")}
      </div>
      <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
        {label}
      </span>
    </div>
  );
}

export default function CountdownTimer1({
  label,
  title,
  subtitle,
  targetDate,
  expiredMessage,
  ctaLabel,
  ctaHref,
}: CountdownTimer1Props) {
  // `mounted` stays false during SSR/first client render so the initial markup
  // matches; once mounted we derive the countdown synchronously from targetDate
  // (re-derived on every interval tick) without a setState in the effect body.
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!targetDate) return;

    const target = new Date(targetDate);
    if (isNaN(target.getTime())) return;

    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [targetDate]);

  let timeLeft: TimeLeft | null | undefined = undefined;
  if (mounted && targetDate) {
    const target = new Date(targetDate);
    if (!isNaN(target.getTime())) {
      timeLeft = calculateTimeLeft(target);
    }
  }

  const isExpired = timeLeft === null;

  return (
    <InViewLift delayMs={30}>
      <section className="px-4 py-14 md:py-20">
        <div className="mx-auto w-full max-w-4xl text-center">
          <InViewLift delayMs={60}>
            <div className="mb-8 space-y-3">
              {label ? (
                <div className="inline-flex rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-primary">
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
            </div>
          </InViewLift>

          <InViewLift delayMs={120}>
            {isExpired && expiredMessage ? (
              <p className="text-lg font-medium text-muted-foreground">
                {expiredMessage}
              </p>
            ) : null}

            {timeLeft && !isExpired ? (
              <div className="flex items-center justify-center gap-3 md:gap-5">
                <TimeBox value={timeLeft.days} label="Days" />
                <span className="-mt-4 text-2xl font-light text-muted-foreground">
                  :
                </span>
                <TimeBox value={timeLeft.hours} label="Hours" />
                <span className="-mt-4 text-2xl font-light text-muted-foreground">
                  :
                </span>
                <TimeBox value={timeLeft.minutes} label="Min" />
                <span className="-mt-4 text-2xl font-light text-muted-foreground">
                  :
                </span>
                <TimeBox value={timeLeft.seconds} label="Sec" />
              </div>
            ) : null}
          </InViewLift>

          {ctaLabel?.trim() && ctaHref?.trim() ? (
            <InViewLift delayMs={180}>
              <div className="mt-8">
                <Button asChild className="rounded-full px-6">
                  <SmartLink href={ctaHref}>{ctaLabel}</SmartLink>
                </Button>
              </div>
            </InViewLift>
          ) : null}
        </div>
      </section>
    </InViewLift>
  );
}
