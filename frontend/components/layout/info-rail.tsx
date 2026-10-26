"use client";

import { cn } from "@/lib/utils";
import { Calendar } from "lucide-react";
import Link from "next/link";
import { Fragment, useEffect, useState } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/config";
import type { InfoRailConfig } from "@/lib/header/types";
import { resolveInfoRailIcon } from "@/lib/header/info-rail-icons";

/** Responsive visibility per position: first always, then progressively shown. */
const SEGMENT_VISIBILITY = ["inline-flex", "hidden sm:inline-flex", "hidden md:inline-flex", "hidden lg:inline-flex"];
const DOT_VISIBILITY = ["inline", "hidden sm:inline", "hidden md:inline", "hidden lg:inline"];

function pad2(n: number) {
  return n.toString().padStart(2, "0");
}

function CountdownPill({
  target,
  label,
  expiredText,
  hideWhenExpired,
  accent,
}: {
  target: string;
  label: string;
  expiredText: string;
  hideWhenExpired: boolean;
  accent?: string;
}) {
  // Compute only after mount to avoid SSR/client hydration mismatches.
  const [remaining, setRemaining] = useState<number | null>(null);

  useEffect(() => {
    const targetMs = new Date(target).getTime();
    if (Number.isNaN(targetMs)) return;
    const tick = () => setRemaining(targetMs - Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [target]);

  if (remaining === null) {
    return (
      <span className="inline-flex items-center gap-1.5 font-medium" suppressHydrationWarning>
        <Calendar className="h-3 w-3" style={accent ? { color: accent } : undefined} />
        <span>{label}</span>
      </span>
    );
  }

  if (remaining <= 0) {
    if (hideWhenExpired) return null;
    return (
      <span className="inline-flex items-center gap-1.5 font-medium">
        <Calendar className="h-3 w-3" style={accent ? { color: accent } : undefined} />
        <span>{expiredText}</span>
      </span>
    );
  }

  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return (
    <span className="inline-flex items-center gap-1.5 font-medium tabular-nums">
      <Calendar className="h-3 w-3" style={accent ? { color: accent } : undefined} />
      {label && <span>{label}</span>}
      <span>
        {days > 0 && `${days}T `}
        {pad2(hours)}:{pad2(minutes)}:{pad2(seconds)}
      </span>
    </span>
  );
}

/**
 * The thin top info strip ("InfoRail"). Presentational + admin-configurable.
 * Shared by the public CduHeader and the legacy admin Header.
 */
export default function InfoRail({
  config,
  locale,
  hidden = false,
}: {
  config: InfoRailConfig;
  locale: Locale;
  hidden?: boolean;
}) {
  const pick = (de: string, en?: string) => (locale !== DEFAULT_LOCALE && en ? en : de);
  const accent = config.style.accentColor || undefined;

  const railStyle: React.CSSProperties = {};
  if (config.style.bgColor) railStyle.backgroundColor = config.style.bgColor;
  if (config.style.textColor) railStyle.color = config.style.textColor;

  const showCountdown = config.countdown.enabled && config.countdown.target.trim() !== "";

  const segments = config.items.map((item, i) => {
    const Icon = resolveInfoRailIcon(item.icon);
    const pos = (showCountdown ? 1 : 0) + i;
    const vis = SEGMENT_VISIBILITY[Math.min(pos, SEGMENT_VISIBILITY.length - 1)];
    const dotVis = DOT_VISIBILITY[Math.min(pos, DOT_VISIBILITY.length - 1)];
    const inner = (
      <>
        <Icon className="h-3 w-3" style={pos === 0 && accent ? { color: accent } : undefined} />
        <span>{pick(item.text, item.textEn)}</span>
      </>
    );
    return (
      <Fragment key={item.id}>
        {pos > 0 && <span className={cn("opacity-30", dotVis)}>·</span>}
        {item.href ? (
          <Link href={item.href} className={cn("items-center gap-1.5 hover:opacity-80", vis)}>
            {inner}
          </Link>
        ) : (
          <span className={cn("items-center gap-1.5", vis)}>{inner}</span>
        )}
      </Fragment>
    );
  });

  return (
    <div
      aria-hidden={hidden}
      style={railStyle}
      className={cn(
        "overflow-hidden border-b transition-[height,opacity] duration-300 ease-out",
        config.style.bgColor ? "border-border/40" : "border-border/40 bg-muted/40",
        hidden ? "pointer-events-none h-0 opacity-0" : "h-8 opacity-100",
      )}
    >
      <div
        className={cn(
          "mx-auto flex h-8 max-w-6xl items-center justify-center gap-3 px-4 text-[11px] tracking-wide md:gap-6",
          config.style.textColor ? "" : "text-muted-foreground",
        )}
      >
        {showCountdown && (
          <CountdownPill
            target={config.countdown.target}
            label={pick(config.countdown.label, config.countdown.labelEn)}
            expiredText={pick(config.countdown.expiredText, config.countdown.expiredTextEn)}
            hideWhenExpired={config.countdown.hideWhenExpired}
            accent={accent}
          />
        )}
        {segments}
      </div>
    </div>
  );
}
