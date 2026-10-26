"use client";

import AdminStatCard from "@/components/admin/shared/admin-stat-card";
import { Button } from "@/components/ui/button";
import {
  buildQrAnalyticsSummary,
  buildQrCampaignBreakdown,
  type CampaignBreakdownItem,
  type CountItem,
  type DailyPoint,
} from "@/lib/qr-codes/analytics";
import type { QrScanRow } from "@/lib/qr-codes/types";
import {
  BarChart3,
  ChevronDown,
  ChevronRight,
  LineChart,
  Megaphone,
  MousePointerClick,
  ScanLine,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";

const RANGE_OPTIONS = [7, 14, 30, 60, 90] as const;
type ChartMode = "bar" | "line";

type QrAnalyticsDashboardProps = {
  scans: QrScanRow[];
  codeTitles?: Record<string, string>;
  /** qr_code_id -> campaign name (null/"" → unassigned). Enables the campaign section. */
  codeCampaigns?: Record<string, string | null>;
  scope: "global" | "single";
  heading?: string;
};

function formatPercent(count: number, total: number) {
  if (total <= 0) return "0 %";
  return `${Math.round((count / total) * 100)} %`;
}

/* ── TopList ── */
function TopList({ title, items, total }: { title: string; items: CountItem[]; total: number }) {
  const max = Math.max(1, ...items.map((i) => i.count));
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
function TrendBars({ daily }: { daily: DailyPoint[] }) {
  const max = Math.max(1, ...daily.map((p) => p.count));
  return (
    <div className="mt-4 grid grid-cols-7 gap-2 sm:grid-cols-14">
      {daily.map((p) => (
        <div key={p.day} className="flex flex-col items-center gap-1">
          <div className="flex h-28 w-full items-end">
            <div
              className="w-full rounded-t bg-primary/85 transition-colors hover:bg-primary"
              style={{
                height: `${Math.max(p.count === 0 ? 6 : 12, Math.round((p.count / max) * 100))}%`,
              }}
              title={`${p.label}: ${p.count}`}
            />
          </div>
          <p className="text-[10px] text-muted-foreground">{p.label}</p>
        </div>
      ))}
    </div>
  );
}

/* ── TrendLine ── */
function TrendLine({ daily }: { daily: DailyPoint[] }) {
  if (daily.length === 0) {
    return <p className="mt-4 text-sm text-muted-foreground">Keine Daten vorhanden.</p>;
  }
  const width = 100;
  const height = 40;
  const max = Math.max(1, ...daily.map((p) => p.count));
  const points = daily
    .map((p, i) => {
      const x = daily.length <= 1 ? 0 : (i / (daily.length - 1)) * width;
      const y = height - (p.count / max) * height;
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
          {daily.map((p, i) => {
            const x = daily.length <= 1 ? 0 : (i / (daily.length - 1)) * width;
            const y = height - (p.count / max) * height;
            return (
              <circle key={p.day} cx={x} cy={y} r="1.5" className="fill-primary">
                <title>{`${p.label}: ${p.count}`}</title>
              </circle>
            );
          })}
        </svg>
      </div>
      <div className="mt-3 grid grid-cols-7 gap-2 text-center sm:grid-cols-14">
        {daily.map((p) => (
          <p key={p.day} className="text-[10px] text-muted-foreground">
            {p.label}
          </p>
        ))}
      </div>
    </div>
  );
}

/* ── Campaign breakdown ── */
function CampaignRow({
  item,
  totalScans,
  maxScans,
}: {
  item: CampaignBreakdownItem;
  totalScans: number;
  maxScans: number;
}) {
  const [open, setOpen] = useState(false);
  const barWidth = Math.max(8, Math.round((item.scans / maxScans) * 100));

  return (
    <li className="rounded-md border border-border bg-card">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-start gap-3 p-4 text-left"
        aria-expanded={open}
      >
        <span className="mt-0.5 text-muted-foreground">
          {open ? (
            <ChevronDown className="h-4 w-4" />
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`truncate text-sm font-semibold ${
                item.isUnassigned ? "text-muted-foreground italic" : ""
              }`}
            >
              {item.campaign}
            </span>
            <span className="shrink-0 font-mono text-sm font-semibold text-accent">
              {item.scans}
            </span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-secondary">
            <div
              className="h-2 rounded-full bg-accent"
              style={{ width: `${barWidth}%` }}
            />
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 font-mono text-[11px] text-muted-foreground">
            <span>
              {item.codeCount} Code{item.codeCount === 1 ? "" : "s"}
            </span>
            <span>{formatPercent(item.scans, totalScans)} der Scans</span>
            {item.busiestDay && <span>Bester Tag: {item.busiestDay.label} ({item.busiestDay.count})</span>}
            {item.topCode && (
              <span className="truncate">Top-Code: {item.topCode.label} ({item.topCode.count})</span>
            )}
          </div>
        </div>
      </button>

      {open && (
        <div className="border-t border-border px-4 py-4">
          <TrendBars daily={item.daily} />
          {item.codes.length > 0 ? (
            <ul className="mt-4 space-y-2">
              {item.codes.map((c) => (
                <li
                  key={c.label}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="truncate">{c.label}</span>
                  <span className="font-mono text-muted-foreground">
                    {c.count} ({formatPercent(c.count, item.scans)})
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-muted-foreground">
              Keine Scans in diesem Zeitraum.
            </p>
          )}
        </div>
      )}
    </li>
  );
}

function CampaignBreakdown({ items }: { items: CampaignBreakdownItem[] }) {
  const totalScans = items.reduce((sum, i) => sum + i.scans, 0);
  const maxScans = Math.max(1, ...items.map((i) => i.scans));

  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2">
        <Megaphone className="h-5 w-5 text-accent" />
        <h2 className="text-lg font-semibold">Auswertung pro Kampagne/Aktion</h2>
      </div>
      {items.length === 0 ? (
        <p className="rounded-md border border-border bg-card p-5 text-sm text-muted-foreground">
          Noch keine QR-Codes vorhanden.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((item) => (
            <CampaignRow
              key={item.campaign}
              item={item}
              totalScans={totalScans}
              maxScans={maxScans}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

export default function QrAnalyticsDashboard({
  scans,
  codeTitles,
  codeCampaigns,
  scope,
  heading,
}: QrAnalyticsDashboardProps) {
  const [rangeDays, setRangeDays] = useState<number>(30);
  const [chartMode, setChartMode] = useState<ChartMode>("bar");

  const titleMap = useMemo(
    () => new Map(Object.entries(codeTitles ?? {})),
    [codeTitles],
  );
  const summary = useMemo(
    () => buildQrAnalyticsSummary(scans, rangeDays, titleMap),
    [scans, rangeDays, titleMap],
  );

  const showCampaigns = scope === "global" && codeCampaigns !== undefined;
  const campaignMap = useMemo(
    () => new Map(Object.entries(codeCampaigns ?? {})),
    [codeCampaigns],
  );
  const campaigns = useMemo(
    () =>
      showCampaigns
        ? buildQrCampaignBreakdown(scans, rangeDays, campaignMap, titleMap)
        : [],
    [showCampaigns, scans, rangeDays, campaignMap, titleMap],
  );

  return (
    <div className="space-y-6">
      {heading && <h2 className="text-lg font-semibold">{heading}</h2>}

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <AdminStatCard
          label="Scans gesamt"
          value={summary.totalScans}
          icon={<ScanLine className="h-4 w-4" />}
          color="blue"
        />
        <AdminStatCard
          label={`Scans (${rangeDays} Tage)`}
          value={summary.scansInRange}
          icon={<MousePointerClick className="h-4 w-4" />}
          color="green"
        />
        <AdminStatCard
          label="Aktive Tage"
          value={summary.uniqueDays}
          icon={<Users className="h-4 w-4" />}
          color="purple"
        />
        <AdminStatCard
          label="Bester Tag"
          value={summary.busiestDay ? summary.busiestDay.count : 0}
          description={summary.busiestDay?.label}
          icon={<BarChart3 className="h-4 w-4" />}
          color="yellow"
        />
      </div>

      {/* Trend */}
      <article className="rounded-md border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold">Scan-Verlauf</h2>
          <div className="flex items-center gap-2">
            <div className="flex rounded-lg border border-border p-0.5">
              {RANGE_OPTIONS.map((days) => (
                <button
                  key={days}
                  onClick={() => setRangeDays(days)}
                  className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                    rangeDays === days
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {days}T
                </button>
              ))}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setChartMode((m) => (m === "bar" ? "line" : "bar"))}
            >
              {chartMode === "bar" ? (
                <LineChart className="h-4 w-4" />
              ) : (
                <BarChart3 className="h-4 w-4" />
              )}
            </Button>
          </div>
        </div>
        {chartMode === "bar" ? (
          <TrendBars daily={summary.daily} />
        ) : (
          <TrendLine daily={summary.daily} />
        )}
      </article>

      {/* Breakdown lists */}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {scope === "global" && (
          <TopList title="Top QR-Codes" items={summary.topCodes} total={summary.scansInRange} />
        )}
        <TopList title="Geräte" items={summary.topDevices} total={summary.scansInRange} />
        <TopList title="Browser" items={summary.topBrowsers} total={summary.scansInRange} />
        <TopList title="Betriebssysteme" items={summary.topOS} total={summary.scansInRange} />
        <TopList title="Herkunft" items={summary.topReferrers} total={summary.scansInRange} />
      </div>

      {showCampaigns && <CampaignBreakdown items={campaigns} />}
    </div>
  );
}
