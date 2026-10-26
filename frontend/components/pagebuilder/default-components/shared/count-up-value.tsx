"use client";

import { cn } from "@/lib/utils";
import { useEffect, useMemo, useRef, useState } from "react";

type ParsedValue = {
  prefix: string;
  target: number;
  suffix: string;
};

type CountUpValueProps = {
  value: string;
  className?: string;
  durationMs?: number;
};

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function resolveDurationMs(target: number, baseDurationMs: number) {
  const safeTarget = Math.max(1, target);
  const minLog = 1;
  const maxLog = 5;
  const normalized = clamp((Math.log10(safeTarget) - minLog) / (maxLog - minLog), 0, 1);
  const slowest = baseDurationMs * 1.9;
  const fastest = baseDurationMs * 0.75;
  return Math.round(slowest - (slowest - fastest) * normalized);
}

function parseValue(raw: string): ParsedValue | null {
  const trimmed = raw.trim();
  const match = trimmed.match(/^([^0-9-]*)(\d[\d.,\s]*)(.*)$/);
  if (!match) return null;

  const [, prefix, numericPart, suffix] = match;
  if (/[/:]/.test(suffix)) return null;

  const digits = numericPart.replace(/[^\d]/g, "");
  if (!digits) return null;

  const target = Number.parseInt(digits, 10);
  if (!Number.isFinite(target)) return null;

  return {
    prefix,
    target,
    suffix: suffix.trim(),
  };
}

export default function CountUpValue({
  value,
  className,
  durationMs = 1100,
}: CountUpValueProps) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [current, setCurrent] = useState(0);
  const parsed = useMemo(() => parseValue(value), [value]);
  const resolvedDurationMs = useMemo(
    () => (parsed ? resolveDurationMs(parsed.target, durationMs) : durationMs),
    [durationMs, parsed],
  );
  const reducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    [],
  );

  useEffect(() => {
    const node = ref.current;
    if (!node || isVisible) return;

    if (typeof IntersectionObserver === "undefined") {
      // No observer support: reveal on the next frame so the state update does
      // not run synchronously inside the effect body.
      const raf = window.requestAnimationFrame(() => setIsVisible(true));
      return () => window.cancelAnimationFrame(raf);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        setIsVisible(true);
        observer.disconnect();
      },
      { threshold: 0.45, rootMargin: "-8% 0px -10% 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible]);

  useEffect(() => {
    if (!parsed || !isVisible || reducedMotion) return;

    let frame = 0;
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min((now - start) / resolvedDurationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      // The first frame (progress ≈ 0) resets the displayed value to 0.
      setCurrent(Math.round(parsed.target * eased));
      if (progress < 1) frame = window.requestAnimationFrame(step);
    };

    frame = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(frame);
  }, [isVisible, parsed, reducedMotion, resolvedDurationMs]);

  if (!parsed) {
    return (
      <span ref={ref} className={className}>
        {value}
      </span>
    );
  }

  // With reduced motion we skip the animation and show the final value once
  // the element is in view, deriving it instead of setting state in an effect.
  const displayed = reducedMotion && isVisible ? parsed.target : current;
  const formatted = new Intl.NumberFormat("de-DE").format(displayed);
  const suffix = parsed.suffix.length > 0 ? ` ${parsed.suffix}` : "";

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {parsed.prefix}
      {formatted}
      {suffix}
    </span>
  );
}
