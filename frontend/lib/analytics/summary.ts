export type PageViewEventRow = {
  created_at: string;
  path: string;
  referrer_host: string | null;
  utm_source: string | null;
  session_id: string | null;
  device_type: string | null;
  browser: string | null;
  os: string | null;
};

export type CountItem = {
  label: string;
  count: number;
};

export type DailyPoint = {
  day: string;
  label: string;
  count: number;
};

export type AnalyticsSummary = {
  totalViews: number;
  uniqueSessions: number;
  uniquePaths: number;
  todayViews: number;
  daily: DailyPoint[];
  topRoutes: CountItem[];
  topReferrers: CountItem[];
  topSources: CountItem[];
  topDevices: CountItem[];
  topBrowsers: CountItem[];
  topOS: CountItem[];
};

function toIsoDay(input: string) {
  const date = new Date(input);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function formatDayLabel(day: string) {
  const [year, month, date] = day.split("-");
  if (!year || !month || !date) return day;
  return `${date}.${month}`;
}

function buildTopList(source: Map<string, number>, limit: number): CountItem[] {
  return [...source.entries()]
    .sort((a, b) => {
      if (b[1] !== a[1]) return b[1] - a[1];
      return a[0].localeCompare(b[0]);
    })
    .slice(0, limit)
    .map(([label, count]) => ({ label, count }));
}

function increment(map: Map<string, number>, key: string | null | undefined, fallback: string) {
  const normalized = (key ?? "").trim().toLowerCase() || fallback;
  map.set(normalized, (map.get(normalized) ?? 0) + 1);
}

export function buildAnalyticsSummary(
  events: PageViewEventRow[],
  days = 14,
): AnalyticsSummary {
  const now = new Date();
  const dailyCounts = new Map<string, number>();
  const pathCounts = new Map<string, number>();
  const referrerCounts = new Map<string, number>();
  const sourceCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();
  const browserCounts = new Map<string, number>();
  const osCounts = new Map<string, number>();
  const sessionSet = new Set<string>();
  const uniquePaths = new Set<string>();

  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  start.setUTCDate(start.getUTCDate() - (Math.max(days, 1) - 1));
  const todayIso = now.toISOString().slice(0, 10);

  let todayViews = 0;

  for (const event of events) {
    const day = toIsoDay(event.created_at);
    if (!day) continue;

    const path = (event.path ?? "").trim();
    if (!path) continue;

    const eventDate = new Date(`${day}T00:00:00.000Z`);
    if (eventDate >= start) {
      dailyCounts.set(day, (dailyCounts.get(day) ?? 0) + 1);
    }

    if (day === todayIso) {
      todayViews += 1;
    }

    pathCounts.set(path, (pathCounts.get(path) ?? 0) + 1);
    uniquePaths.add(path);

    increment(referrerCounts, event.referrer_host, "direct");
    increment(sourceCounts, event.utm_source, "(none)");

    // Device / Browser / OS
    if (event.device_type) {
      const dt = event.device_type.charAt(0).toUpperCase() + event.device_type.slice(1);
      deviceCounts.set(dt, (deviceCounts.get(dt) ?? 0) + 1);
    }
    if (event.browser) {
      browserCounts.set(event.browser, (browserCounts.get(event.browser) ?? 0) + 1);
    }
    if (event.os) {
      osCounts.set(event.os, (osCounts.get(event.os) ?? 0) + 1);
    }

    const sessionId = (event.session_id ?? "").trim();
    if (sessionId) {
      sessionSet.add(sessionId);
    }
  }

  const daily: DailyPoint[] = [];
  for (let offset = Math.max(days, 1) - 1; offset >= 0; offset -= 1) {
    const dayDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    dayDate.setUTCDate(dayDate.getUTCDate() - offset);
    const day = dayDate.toISOString().slice(0, 10);
    daily.push({
      day,
      label: formatDayLabel(day),
      count: dailyCounts.get(day) ?? 0,
    });
  }

  return {
    totalViews: events.length,
    uniqueSessions: sessionSet.size,
    uniquePaths: uniquePaths.size,
    todayViews,
    daily,
    topRoutes: buildTopList(pathCounts, 10),
    topReferrers: buildTopList(referrerCounts, 8),
    topSources: buildTopList(sourceCounts, 8),
    topDevices: buildTopList(deviceCounts, 6),
    topBrowsers: buildTopList(browserCounts, 8),
    topOS: buildTopList(osCounts, 6),
  };
}
