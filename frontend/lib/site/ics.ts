// ---------------------------------------------------------------------------
// ICS-/Kalender-Export für Events.
//
// Reine String-Builder (kein DB-/Netz-Zugriff). Client-seitig via
// Blob-Download genutzt (siehe `components/site/event-calendar.tsx`).
// ---------------------------------------------------------------------------

/** Default-Dauer eines Termins, wenn keine Endzeit bekannt ist (2 Stunden). */
const DEFAULT_DURATION_MS = 2 * 60 * 60 * 1000;

/** RFC-5545: TEXT-Escaping für SUMMARY/LOCATION/DESCRIPTION. */
function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/** Datum → "YYYYMMDDTHHMMSSZ" (UTC, RFC-5545 form). */
function toIcsUtc(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

/**
 * RFC-5545 empfiehlt Zeilen ≤ 75 Oktette; lange Zeilen werden „gefoldet"
 * (CRLF + ein Leerzeichen). Wir falten konservativ nach 73 Zeichen.
 */
function foldLine(line: string): string {
  if (line.length <= 73) return line;
  const parts: string[] = [];
  let rest = line;
  parts.push(rest.slice(0, 73));
  rest = rest.slice(73);
  while (rest.length > 0) {
    parts.push(" " + rest.slice(0, 72));
    rest = rest.slice(72);
  }
  return parts.join("\r\n");
}

export type IcsEventInput = {
  uid: string;
  start: Date;
  end: Date;
  summary: string;
  description?: string;
  location?: string;
  url?: string;
  /** Quelle für DTSTAMP/Erstellzeit (Default: jetzt). */
  stamp?: Date;
};

/** Baut einen vollständigen VCALENDAR-/VEVENT-String (CRLF-terminiert). */
export function buildIcs(input: IcsEventInput): string {
  const stamp = input.stamp ?? new Date();
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//NextCMS//Events//DE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${input.uid}`,
    `DTSTAMP:${toIcsUtc(stamp)}`,
    `DTSTART:${toIcsUtc(input.start)}`,
    `DTEND:${toIcsUtc(input.end)}`,
    `SUMMARY:${escapeIcsText(input.summary)}`,
  ];
  if (input.description) lines.push(`DESCRIPTION:${escapeIcsText(input.description)}`);
  if (input.location) lines.push(`LOCATION:${escapeIcsText(input.location)}`);
  if (input.url) lines.push(`URL:${escapeIcsText(input.url)}`);
  lines.push("END:VEVENT", "END:VCALENDAR");
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

// ---------------------------------------------------------------------------
// DB-Events (`EventRow` aus lib/events/types) — getrennte Datumsfelder:
// `event_date` (YYYY-MM-DD), `event_time` (HH:MM[:SS]), optional
// `event_end_date` / `event_end_time`. Da hier KEIN Zeitzonen-Offset im String
// steckt, interpretieren wir die Felder als lokale Zeit (`new Date(y,m,d,...)`)
// und konvertieren dann nach UTC.
// ---------------------------------------------------------------------------

export type DbCalendarEvent = {
  slug: string;
  name: string;
  description?: string | null;
  location?: string | null;
  event_date: string;
  event_time?: string | null;
  event_end_date?: string | null;
  event_end_time?: string | null;
};

/** "YYYY-MM-DD" + optional "HH:MM[:SS]" → lokales Date (oder null). */
function parseDbDateTime(date: string | null | undefined, time?: string | null): Date | null {
  if (!date) return null;
  const dm = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!dm) return null;
  const y = Number(dm[1]);
  const mo = Number(dm[2]) - 1;
  const da = Number(dm[3]);
  let h = 0;
  let mi = 0;
  if (time) {
    const tm = /^(\d{1,2}):(\d{2})/.exec(time.trim());
    if (tm) {
      h = Number(tm[1]);
      mi = Number(tm[2]);
    }
  }
  const d = new Date(y, mo, da, h, mi, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d;
}

function dbEventBounds(ev: DbCalendarEvent): { start: Date; end: Date } | null {
  const start = parseDbDateTime(ev.event_date, ev.event_time);
  if (!start) return null;
  const end =
    parseDbDateTime(ev.event_end_date ?? ev.event_date, ev.event_end_time ?? ev.event_time) ??
    new Date(start.getTime() + DEFAULT_DURATION_MS);
  // Endzeit nie vor Start (z. B. fehlende Endzeit) → Default-Dauer.
  return {
    start,
    end: end.getTime() > start.getTime() ? end : new Date(start.getTime() + DEFAULT_DURATION_MS),
  };
}

/** .ics-String für ein DB-Event (oder null, wenn kein gültiges Datum). */
export function buildDbEventIcs(ev: DbCalendarEvent): string | null {
  const bounds = dbEventBounds(ev);
  if (!bounds) return null;
  return buildIcs({
    uid: `${ev.slug}@nextcms.events`,
    start: bounds.start,
    end: bounds.end,
    summary: ev.name,
    description: ev.description ?? undefined,
    location: ev.location ?? undefined,
  });
}

/** Google-Calendar-Deeplink für ein DB-Event (oder null). */
export function dbGoogleCalendarUrl(ev: DbCalendarEvent): string | null {
  const bounds = dbEventBounds(ev);
  if (!bounds) return null;
  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: ev.name,
    dates: `${toIcsUtc(bounds.start)}/${toIcsUtc(bounds.end)}`,
  });
  if (ev.description) params.set("details", ev.description);
  if (ev.location) params.set("location", ev.location);
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
