"use client";

import { useState, useSyncExternalStore } from "react";
import { CalendarPlus, Check, CalendarClock } from "lucide-react";
import { usePrefersReducedMotion } from "@/components/site/motion";
import {
  buildDbEventIcs,
  dbGoogleCalendarUrl,
  type DbCalendarEvent,
} from "@/lib/site/ics";

// ---------------------------------------------------------------------------
// "Now" als External Store — der erste Server-/Client-Snapshot ist immer `null`,
// sodass relative Zeitangaben (Countdown) NICHT serverseitig gerendert werden
// und es keinen Hydration-Mismatch gibt. Erst nach dem Mount liefert der Store
// einen echten Zeitwert (und tickt stündlich nach).
// ---------------------------------------------------------------------------
let nowValue: number | null = null;
const nowListeners = new Set<() => void>();
let nowTimer: ReturnType<typeof setInterval> | null = null;

function subscribeNow(onChange: () => void): () => void {
  nowListeners.add(onChange);
  if (nowValue === null) {
    nowValue = Date.now();
    onChange();
  }
  if (nowTimer === null) {
    nowTimer = setInterval(() => {
      nowValue = Date.now();
      nowListeners.forEach((l) => l());
    }, 3_600_000);
  }
  return () => {
    nowListeners.delete(onChange);
    if (nowListeners.size === 0 && nowTimer !== null) {
      clearInterval(nowTimer);
      nowTimer = null;
    }
  };
}

/** Client-only "now" in ms; `null` bis nach dem Mount (hydration-sicher). */
function useNow(): number | null {
  return useSyncExternalStore(
    subscribeNow,
    () => nowValue,
    () => null,
  );
}

const DAY_MS = 86_400_000;
const relFmt = new Intl.RelativeTimeFormat("de", { numeric: "auto" });

/**
 * Relatives Countdown-Badge für einen kommenden Termin
 * ("heute" / "morgen" / "in 12 Tagen"). Rendert serverseitig nichts (null),
 * erscheint erst client-seitig → kein Hydration-Mismatch.
 */
export function EventCountdownBadge({ dateIso }: { dateIso: string }) {
  return <CountdownBadge date={dateIso} />;
}

/**
 * Countdown-Badge für DB-Events: nimmt das `event_date`-Feld ("YYYY-MM-DD").
 * Gleiches Verhalten/Markup wie `EventCountdownBadge`.
 */
export function DbEventCountdownBadge({ eventDate }: { eventDate: string | null | undefined }) {
  if (!eventDate) return null;
  return <CountdownBadge date={eventDate} />;
}

function CountdownBadge({ date }: { date: string }) {
  const now = useNow();
  if (now === null) return null;

  const startDay = new Date(date);
  if (Number.isNaN(startDay.getTime())) return null;

  startDay.setHours(0, 0, 0, 0);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((startDay.getTime() - today.getTime()) / DAY_MS);

  if (diffDays < 0) return null; // vergangen — kein Countdown

  const label = relFmt.format(diffDays, "day");

  return (
    <span
      suppressHydrationWarning
      className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent/5 px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-accent"
    >
      <CalendarClock className="h-3 w-3" aria-hidden />
      {label}
    </span>
  );
}

function triggerDownload(filename: string, contents: string) {
  const blob = new Blob([contents], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

/**
 * Kompakter Icon-Button für DB-Events (`EventRow`-kompatibel). Lädt die .ics
 * direkt herunter; falls das Datum fehlt/ungültig ist, wird nichts gerendert.
 */
export function AddToCalendarDbIconButton({ event }: { event: DbCalendarEvent }) {
  const reduced = usePrefersReducedMotion();
  const [done, setDone] = useState(false);

  const ics = buildDbEventIcs(event);
  if (!ics) return null;

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!ics) return;
    triggerDownload(`${event.slug}.ics`, ics);
    setDone(true);
    if (!reduced) setTimeout(() => setDone(false), 2000);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={`Termin „${event.name}" zum Kalender hinzufügen (.ics)`}
      title="In Kalender eintragen"
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:border-accent hover:text-accent"
    >
      {done ? (
        <Check className="h-4 w-4 text-accent" aria-hidden />
      ) : (
        <CalendarPlus className="h-4 w-4" aria-hidden />
      )}
    </button>
  );
}

/**
 * "In Kalender eintragen" für DB-Events: .ics-Download + Google-Deeplink.
 * Rendert nichts, wenn kein gültiges Datum vorliegt.
 */
export function AddToCalendarDbEvent({
  event,
  className,
}: {
  event: DbCalendarEvent;
  className?: string;
}) {
  const reduced = usePrefersReducedMotion();
  const [done, setDone] = useState(false);

  const ics = buildDbEventIcs(event);
  const gcal = dbGoogleCalendarUrl(event);
  if (!ics) return null;

  function handleIcs() {
    if (!ics) return;
    triggerDownload(`${event.slug}.ics`, ics);
    setDone(true);
    if (!reduced) setTimeout(() => setDone(false), 2500);
  }

  return (
    <div className={["flex flex-wrap gap-3", className].filter(Boolean).join(" ")}>
      <button
        type="button"
        onClick={handleIcs}
        aria-label={`Termin „${event.name}" zum Kalender hinzufügen (.ics)`}
        className="inline-flex min-h-11 items-center gap-2 rounded-md bg-accent px-5 py-3 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
      >
        {done ? (
          <>
            <Check className="h-4 w-4" aria-hidden />
            Heruntergeladen
          </>
        ) : (
          <>
            <CalendarPlus className="h-4 w-4" aria-hidden />
            In Kalender eintragen
          </>
        )}
      </button>
      {gcal ? (
        <a
          href={gcal}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2 rounded-md border border-border px-5 py-3 text-sm font-semibold text-primary transition-colors hover:border-accent hover:text-accent"
        >
          <CalendarClock className="h-4 w-4" aria-hidden />
          Google Kalender
        </a>
      ) : null}
    </div>
  );
}
