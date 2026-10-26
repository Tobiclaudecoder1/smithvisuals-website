"use client";

import { buildAnalyticsSummary, type CountItem, type PageViewEventRow } from "@/lib/analytics/summary";
import { Button } from "@/components/ui/button";
import { RotateCcw, CalendarDays, ChevronLeft } from "lucide-react";
import { useMemo, useState, useTransition } from "react";

type AnalyticsDashboardProps = {
  events: PageViewEventRow[];
  relationMissing: boolean;
  resetAction: () => Promise<{ success: boolean; error?: string }>;
};

type ChartMode = "bar" | "line";

const RANGE_OPTIONS = [7, 14, 30, 60, 90] as const;

function formatPercent(count: number, total: number) {
  if (total <= 0) return "0 %";
  return `${Math.round((count / total) * 100)} %`;
}

function formatDateDE(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}.${m}.${y}`;
}

/* ── TopList ── */
function TopList({
  title,
  items,
  total,
}: {
  title: string;
  items: CountItem[];
  total: number;
}) {
  const max = Math.max(1, ...items.map((item) => item.count));

  return (
    <article className="rounded-md border border-border bg-card p-5">
      <h2 className="text-base font-semibold">{title}</h2>
      {items.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">Keine Daten vorhanden.</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={item.label}>
              <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                <span className="truncate">{item.label}</span>
                <span className="text-muted-foreground">
                  {item.count} ({formatPercent(item.count, total)})
                </span>
              </div>
              <div className="h-2 rounded-full bg-secondary">
                <div
                  className="h-2 rounded-full bg-primary"
                  style={{ width: `${Math.max(8, Math.round((item.count / max) * 100))}%` }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </article>
  );
}

/* ── TrendBars ── */
function TrendBars({
  daily,
  onSelectDay,
}: {
  daily: Array<{ day: string; label: string; count: number }>;
  onSelectDay: (day: string) => void;
}) {
  const maxDaily = Math.max(1, ...daily.map((point) => point.count));

  return (
    <div className="mt-4 grid grid-cols-7 gap-2 sm:grid-cols-14">
      {daily.map((point) => (
        <button
          key={point.day}
          type="button"
          onClick={() => onSelectDay(point.day)}
          className="flex flex-col items-center gap-1 group cursor-pointer"
        >
          <div className="flex h-28 w-full items-end">
            <div
              className="w-full rounded-t bg-primary/85 group-hover:bg-primary transition-colors"
              style={{
                height: `${Math.max(
                  point.count === 0 ? 6 : 12,
                  Math.round((point.count / maxDaily) * 100),
                )}%`,
              }}
              title={`${point.label}: ${point.count}`}
            />
          </div>
          <p className="text-[10px] text-muted-foreground group-hover:text-foreground transition-colors">
            {point.label}
          </p>
        </button>
      ))}
    </div>
  );
}

/* ── TrendLine ── */
function TrendLine({ daily }: { daily: Array<{ day: string; label: string; count: number }> }) {
  if (daily.length === 0) {
    return <p className="mt-4 text-sm text-muted-foreground">Keine Daten vorhanden.</p>;
  }

  const width = 100;
  const height = 40;
  const max = Math.max(1, ...daily.map((point) => point.count));

  const points = daily
    .map((point, index) => {
      const x = daily.length <= 1 ? 0 : (index / (daily.length - 1)) * width;
      const y = height - (point.count / max) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="mt-4">
      <div className="rounded-md border border-border bg-background/30 p-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-44 w-full">
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            points={points}
            className="text-primary"
          />
          {daily.map((point, index) => {
            const x = daily.length <= 1 ? 0 : (index / (daily.length - 1)) * width;
            const y = height - (point.count / max) * height;
            return (
              <circle
                key={point.day}
                cx={x}
                cy={y}
                r="1.5"
                className="fill-primary"
              >
                <title>{`${point.label}: ${point.count}`}</title>
              </circle>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-2 text-center sm:grid-cols-14">
        {daily.map((point) => (
          <p key={point.day} className="text-[10px] text-muted-foreground">
            {point.label}
          </p>
        ))}
      </div>
    </div>
  );
}

/* ── PieChart ── */
function PieChart({ items, total }: { items: CountItem[]; total: number }) {
  if (items.length === 0 || total <= 0) {
    return <p className="mt-3 text-sm text-muted-foreground">Keine Daten vorhanden.</p>;
  }

  const colors = [
    "hsl(var(--primary))",
    "hsl(var(--primary) / 0.7)",
    "hsl(var(--primary) / 0.5)",
    "hsl(var(--primary) / 0.35)",
    "hsl(var(--primary) / 0.2)",
    "hsl(var(--muted-foreground) / 0.3)",
  ];

  const size = 120;
  const center = size / 2;
  const radius = 48;

  const slices = items.map((item, i) => {
    const angle = (item.count / total) * 360;
    const startAngle =
      -90 +
      items
        .slice(0, i)
        .reduce((sum, prev) => sum + (prev.count / total) * 360, 0);
    const endAngle = startAngle + angle;

    const startRad = (startAngle * Math.PI) / 180;
    const endRad = (endAngle * Math.PI) / 180;
    const largeArc = angle > 180 ? 1 : 0;

    const x1 = center + radius * Math.cos(startRad);
    const y1 = center + radius * Math.sin(startRad);
    const x2 = center + radius * Math.cos(endRad);
    const y2 = center + radius * Math.sin(endRad);

    const d = `M ${center} ${center} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;

    return (
      <path
        key={item.label}
        d={d}
        fill={colors[i % colors.length]}
      >
        <title>{`${item.label}: ${item.count} (${formatPercent(item.count, total)})`}</title>
      </path>
    );
  });

  return (
    <div className="flex items-center gap-4">
      <svg viewBox={`0 0 ${size} ${size}`} className="h-28 w-28 shrink-0">
        {slices}
      </svg>
      <ul className="space-y-1 text-xs">
        {items.map((item, i) => (
          <li key={item.label} className="flex items-center gap-2">
            <span
              className="inline-block h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: colors[i % colors.length] }}
            />
            <span className="text-muted-foreground">
              {item.label} — {item.count} ({formatPercent(item.count, total)})
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ── Day Detail View ── */
function DayDetailView({
  day,
  events,
  onBack,
}: {
  day: string;
  events: PageViewEventRow[];
  onBack: () => void;
}) {
  const dayEvents = useMemo(
    () => events.filter((e) => e.created_at.startsWith(day)),
    [events, day],
  );

  const summary = useMemo(() => buildAnalyticsSummary(dayEvents, 1), [dayEvents]);

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={onBack}
              className="mb-2 inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Zurück zur Übersicht
            </button>
            <h1 className="text-2xl font-semibold">
              <CalendarDays className="mr-2 inline-block h-5 w-5 text-muted-foreground" />
              Tagesansicht: {formatDateDE(day)}
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Detaillierte Auswertung für den {formatDateDE(day)}.
            </p>
          </div>
        </div>
      </section>

      {/* KPI Cards */}
      <section className="mt-6 grid gap-4 sm:grid-cols-3">
        <article className="rounded-md border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Aufrufe</p>
          <p className="mt-2 text-3xl font-semibold">{dayEvents.length}</p>
        </article>
        <article className="rounded-md border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
            Eindeutige Sitzungen
          </p>
          <p className="mt-2 text-3xl font-semibold">{summary.uniqueSessions}</p>
        </article>
        <article className="rounded-md border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
            Erfasste Pfade
          </p>
          <p className="mt-2 text-3xl font-semibold">{summary.uniquePaths}</p>
        </article>
      </section>

      {/* Traffic Sources */}
      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        <TopList title="Top Seiten" items={summary.topRoutes} total={dayEvents.length} />
        <TopList title="Top Referrer" items={summary.topReferrers} total={dayEvents.length} />
        <TopList title="UTM-Quelle" items={summary.topSources} total={dayEvents.length} />
      </section>

      {/* Devices & Technology */}
      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        <article className="rounded-md border border-border bg-card p-5">
          <h2 className="mb-4 text-base font-semibold">Gerätetypen</h2>
          <PieChart items={summary.topDevices} total={dayEvents.length} />
        </article>
        <article className="rounded-md border border-border bg-card p-5">
          <h2 className="mb-4 text-base font-semibold">Browser</h2>
          <PieChart items={summary.topBrowsers} total={dayEvents.length} />
        </article>
        <article className="rounded-md border border-border bg-card p-5">
          <h2 className="mb-4 text-base font-semibold">Betriebssysteme</h2>
          <PieChart items={summary.topOS} total={dayEvents.length} />
        </article>
      </section>

      {/* Hourly breakdown */}
      <section className="mt-6 rounded-md border border-border bg-card p-5">
        <h2 className="text-base font-semibold">Aufrufe nach Stunde</h2>
        <HourlyBars events={dayEvents} />
      </section>
    </main>
  );
}

/* ── HourlyBars ── */
function HourlyBars({ events }: { events: PageViewEventRow[] }) {
  const hourly = useMemo(() => {
    const counts = new Array(24).fill(0) as number[];
    for (const e of events) {
      const hour = new Date(e.created_at).getHours();
      counts[hour] += 1;
    }
    return counts.map((count, hour) => ({
      hour,
      label: `${String(hour).padStart(2, "0")}:00`,
      count,
    }));
  }, [events]);

  const maxCount = Math.max(1, ...hourly.map((h) => h.count));

  if (events.length === 0) {
    return <p className="mt-3 text-sm text-muted-foreground">Keine Daten vorhanden.</p>;
  }

  return (
    <div className="mt-4 grid grid-cols-12 gap-1.5 sm:grid-cols-24">
      {hourly.map((h) => (
        <div key={h.hour} className="flex flex-col items-center gap-1">
          <div className="flex h-20 w-full items-end">
            <div
              className="w-full rounded-t bg-primary/85"
              style={{
                height: `${Math.max(
                  h.count === 0 ? 4 : 10,
                  Math.round((h.count / maxCount) * 100),
                )}%`,
              }}
              title={`${h.label}: ${h.count}`}
            />
          </div>
          <p className="text-[9px] text-muted-foreground">{h.label}</p>
        </div>
      ))}
    </div>
  );
}

/* ── Main Dashboard ── */
export default function AnalyticsDashboard({
  events,
  relationMissing,
  resetAction,
}: AnalyticsDashboardProps) {
  const [rangeDays, setRangeDays] = useState<7 | 14 | 30 | 60 | 90>(14);
  const [chartMode, setChartMode] = useState<ChartMode>("bar");
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [resetPending, startResetTransition] = useTransition();
  const [confirmReset, setConfirmReset] = useState(false);

  const summary = useMemo(() => buildAnalyticsSummary(events, rangeDays), [events, rangeDays]);

  function handleReset() {
    if (!confirmReset) {
      setConfirmReset(true);
      return;
    }
    startResetTransition(async () => {
      await resetAction();
      setConfirmReset(false);
      window.location.reload();
    });
  }

  if (selectedDay) {
    return (
      <DayDetailView
        day={selectedDay}
        events={events}
        onBack={() => setSelectedDay(null)}
      />
    );
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
              Analyse
            </p>
            <h1 className="mt-2 text-2xl font-semibold">Seitenaufrufe</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Zeitraum: letzte {rangeDays} Tage. Aufrufe, Referrer, UTM-Quellen und Geräte.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={rangeDays}
              onChange={(event) => setRangeDays(Number(event.target.value) as 7 | 14 | 30 | 60 | 90)}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              {RANGE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option} Tage
                </option>
              ))}
            </select>
            <select
              value={chartMode}
              onChange={(event) => setChartMode(event.target.value as ChartMode)}
              className="h-10 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="bar">Balken</option>
              <option value="line">Linie</option>
            </select>

            {confirmReset ? (
              <div className="flex items-center gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={resetPending}
                  onClick={handleReset}
                >
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                  {resetPending ? "Wird gelöscht…" : "Wirklich zurücksetzen?"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmReset(false)}
                >
                  Abbrechen
                </Button>
              </div>
            ) : (
              <Button variant="outline" size="sm" onClick={handleReset}>
                <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                Zurücksetzen
              </Button>
            )}
          </div>
        </div>

        {relationMissing ? (
          <p className="mt-4 rounded-md border border-amber-400/50 bg-amber-100/20 px-3 py-2 text-xs text-amber-700">
            Tabelle <code>page_view_events</code> fehlt. Bitte Migration
            <code> 20260309193000_page_view_analytics_and_storage_policies.sql </code>
            ausführen.
          </p>
        ) : null}
      </section>

      {/* KPI-Karten */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-md border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
            Aufrufe ({rangeDays} T)
          </p>
          <p className="mt-2 text-3xl font-semibold">{summary.totalViews}</p>
        </article>
        <article className="rounded-md border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
            Eindeutige Sitzungen
          </p>
          <p className="mt-2 text-3xl font-semibold">{summary.uniqueSessions}</p>
        </article>
        <article className="rounded-md border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
            Erfasste Pfade
          </p>
          <p className="mt-2 text-3xl font-semibold">{summary.uniquePaths}</p>
        </article>
        <article className="rounded-md border border-border bg-card p-5">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
            Aufrufe heute
          </p>
          <p className="mt-2 text-3xl font-semibold">{summary.todayViews}</p>
        </article>
      </section>

      {/* Trend */}
      <section className="mt-6 rounded-md border border-border bg-card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold">Trend (letzte {rangeDays} Tage)</h2>
          {chartMode === "bar" && (
            <p className="text-xs text-muted-foreground">Klicke auf einen Tag für die Tagesansicht</p>
          )}
        </div>
        {chartMode === "bar" ? (
          <TrendBars daily={summary.daily} onSelectDay={setSelectedDay} />
        ) : (
          <TrendLine daily={summary.daily} />
        )}
      </section>

      {/* Traffic-Quellen */}
      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        <TopList title="Top Seiten" items={summary.topRoutes} total={summary.totalViews} />
        <TopList title="Top Referrer" items={summary.topReferrers} total={summary.totalViews} />
        <TopList title="UTM-Quelle" items={summary.topSources} total={summary.totalViews} />
      </section>

      {/* Geräte & Technologie */}
      <section className="mt-6 grid gap-4 lg:grid-cols-3">
        <article className="rounded-md border border-border bg-card p-5">
          <h2 className="mb-4 text-base font-semibold">Gerätetypen</h2>
          <PieChart items={summary.topDevices} total={summary.totalViews} />
        </article>
        <article className="rounded-md border border-border bg-card p-5">
          <h2 className="mb-4 text-base font-semibold">Browser</h2>
          <PieChart items={summary.topBrowsers} total={summary.totalViews} />
        </article>
        <article className="rounded-md border border-border bg-card p-5">
          <h2 className="mb-4 text-base font-semibold">Betriebssysteme</h2>
          <PieChart items={summary.topOS} total={summary.totalViews} />
        </article>
      </section>
    </main>
  );
}
