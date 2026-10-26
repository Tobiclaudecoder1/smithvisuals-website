import type { QrScanRow } from "./types";

export type CountItem = { label: string; count: number };
export type DailyPoint = { day: string; label: string; count: number };

export type QrAnalyticsSummary = {
  totalScans: number;
  rangeDays: number;
  scansInRange: number;
  uniqueDays: number;
  busiestDay: DailyPoint | null;
  daily: DailyPoint[];
  topCodes: CountItem[];
  topDevices: CountItem[];
  topBrowsers: CountItem[];
  topOS: CountItem[];
  topReferrers: CountItem[];
};

/** Bucket label for codes that have no campaign assigned. */
export const NO_CAMPAIGN_LABEL = "(ohne Kampagne)";

/** Per-campaign aggregation of scans across the codes that belong to it. */
export type CampaignBreakdownItem = {
  /** Campaign name, or NO_CAMPAIGN_LABEL for the catch-all bucket. */
  campaign: string;
  /** True for the "(ohne Kampagne)" catch-all bucket. */
  isUnassigned: boolean;
  /** Scans within the selected range attributed to this campaign. */
  scans: number;
  /** Number of distinct QR codes filed under this campaign. */
  codeCount: number;
  /** Continuous daily series (same range/length as the dashboard's). */
  daily: DailyPoint[];
  /** Busiest day in range, or null if no scans. */
  busiestDay: DailyPoint | null;
  /** Highest-scanning single code within the campaign (in range). */
  topCode: CountItem | null;
  /** All codes in the campaign, ranked by scans in range. */
  codes: CountItem[];
};

function dayKey(iso: string): string {
  return iso.slice(0, 10); // YYYY-MM-DD (UTC)
}

function labelDE(dayIso: string): string {
  const [, m, d] = dayIso.split("-");
  return `${d}.${m}.`;
}

function buildTopList(source: Map<string, number>, limit: number): CountItem[] {
  return [...source.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/**
 * Aggregate scan rows into a dashboard-ready summary.
 * @param codeTitles optional map of qr_code_id -> title for the "top codes" list.
 */
export function buildQrAnalyticsSummary(
  scans: QrScanRow[],
  rangeDays: number,
  codeTitles?: Map<string, string>,
): QrAnalyticsSummary {
  const since = Date.now() - rangeDays * 24 * 60 * 60 * 1000;

  const dailyCounts = new Map<string, number>();
  const codeCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();
  const browserCounts = new Map<string, number>();
  const osCounts = new Map<string, number>();
  const referrerCounts = new Map<string, number>();

  let scansInRange = 0;

  for (const scan of scans) {
    const ts = new Date(scan.scanned_at).getTime();
    if (Number.isNaN(ts) || ts < since) continue;
    scansInRange += 1;

    dailyCounts.set(dayKey(scan.scanned_at), (dailyCounts.get(dayKey(scan.scanned_at)) ?? 0) + 1);

    const codeLabel = codeTitles?.get(scan.qr_code_id) ?? scan.qr_code_id;
    codeCounts.set(codeLabel, (codeCounts.get(codeLabel) ?? 0) + 1);

    if (scan.device_type) {
      const dt = scan.device_type.charAt(0).toUpperCase() + scan.device_type.slice(1);
      deviceCounts.set(dt, (deviceCounts.get(dt) ?? 0) + 1);
    }
    if (scan.browser) browserCounts.set(scan.browser, (browserCounts.get(scan.browser) ?? 0) + 1);
    if (scan.os) osCounts.set(scan.os, (osCounts.get(scan.os) ?? 0) + 1);
    referrerCounts.set(
      scan.referrer_host || "Direkt",
      (referrerCounts.get(scan.referrer_host || "Direkt") ?? 0) + 1,
    );
  }

  // Build a continuous daily series covering the whole range (fills gaps with 0).
  const daily: DailyPoint[] = [];
  for (let i = rangeDays - 1; i >= 0; i--) {
    const d = new Date(since + (rangeDays - 1 - i) * 24 * 60 * 60 * 1000);
    const iso = d.toISOString().slice(0, 10);
    daily.push({ day: iso, label: labelDE(iso), count: dailyCounts.get(iso) ?? 0 });
  }

  const busiestDay = daily.reduce<DailyPoint | null>(
    (best, p) => (best === null || p.count > best.count ? p : best),
    null,
  );

  return {
    totalScans: scans.length,
    rangeDays,
    scansInRange,
    uniqueDays: [...dailyCounts.values()].filter((c) => c > 0).length,
    busiestDay: busiestDay && busiestDay.count > 0 ? busiestDay : null,
    daily,
    topCodes: buildTopList(codeCounts, 8),
    topDevices: buildTopList(deviceCounts, 6),
    topBrowsers: buildTopList(browserCounts, 8),
    topOS: buildTopList(osCounts, 6),
    topReferrers: buildTopList(referrerCounts, 8),
  };
}

/**
 * Group scans by campaign and aggregate per-campaign performance.
 *
 * A campaign is the free-text `campaign` field on each QR code; codes without
 * one fall into the NO_CAMPAIGN_LABEL bucket. Codes that exist but were never
 * scanned in range still count toward `codeCount` so empty campaigns surface.
 *
 * @param scans         all scan rows (filtered to `rangeDays` internally)
 * @param rangeDays     trailing window in days (mirrors buildQrAnalyticsSummary)
 * @param codeCampaigns map of qr_code_id -> campaign (null/"" → unassigned)
 * @param codeTitles    optional map of qr_code_id -> title for code labels
 */
export function buildQrCampaignBreakdown(
  scans: QrScanRow[],
  rangeDays: number,
  codeCampaigns: Map<string, string | null>,
  codeTitles?: Map<string, string>,
): CampaignBreakdownItem[] {
  const since = Date.now() - rangeDays * 24 * 60 * 60 * 1000;

  type Acc = {
    campaign: string;
    isUnassigned: boolean;
    scans: number;
    daily: Map<string, number>;
    codeScans: Map<string, number>; // qr_code_id -> scans in range
    codeIds: Set<string>;
  };
  const groups = new Map<string, Acc>();

  const campaignKey = (raw: string | null | undefined): { key: string; label: string } => {
    const trimmed = (raw ?? "").trim();
    return trimmed
      ? { key: trimmed, label: trimmed }
      : { key: "\0__none__", label: NO_CAMPAIGN_LABEL };
  };

  const getGroup = (raw: string | null | undefined): Acc => {
    const { key, label } = campaignKey(raw);
    let g = groups.get(key);
    if (!g) {
      g = {
        campaign: label,
        isUnassigned: label === NO_CAMPAIGN_LABEL,
        scans: 0,
        daily: new Map(),
        codeScans: new Map(),
        codeIds: new Set(),
      };
      groups.set(key, g);
    }
    return g;
  };

  // Seed every known code so empty campaigns / unscanned codes still appear.
  for (const [codeId, campaign] of codeCampaigns) {
    const g = getGroup(campaign);
    g.codeIds.add(codeId);
  }

  for (const scan of scans) {
    const ts = new Date(scan.scanned_at).getTime();
    if (Number.isNaN(ts) || ts < since) continue;

    const campaign = codeCampaigns.get(scan.qr_code_id) ?? null;
    const g = getGroup(campaign);
    g.scans += 1;
    g.codeIds.add(scan.qr_code_id);

    const dk = dayKey(scan.scanned_at);
    g.daily.set(dk, (g.daily.get(dk) ?? 0) + 1);
    g.codeScans.set(scan.qr_code_id, (g.codeScans.get(scan.qr_code_id) ?? 0) + 1);
  }

  const items: CampaignBreakdownItem[] = [...groups.values()].map((g) => {
    // Continuous daily series matching the global dashboard's range/labels.
    const daily: DailyPoint[] = [];
    for (let i = rangeDays - 1; i >= 0; i--) {
      const d = new Date(since + (rangeDays - 1 - i) * 24 * 60 * 60 * 1000);
      const iso = d.toISOString().slice(0, 10);
      daily.push({ day: iso, label: labelDE(iso), count: g.daily.get(iso) ?? 0 });
    }
    const busiest = daily.reduce<DailyPoint | null>(
      (best, p) => (best === null || p.count > best.count ? p : best),
      null,
    );

    const codes: CountItem[] = [...g.codeScans.entries()]
      .map(([codeId, count]) => ({
        label: codeTitles?.get(codeId) ?? codeId,
        count,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      campaign: g.campaign,
      isUnassigned: g.isUnassigned,
      scans: g.scans,
      codeCount: g.codeIds.size,
      daily,
      busiestDay: busiest && busiest.count > 0 ? busiest : null,
      topCode: codes[0] ?? null,
      codes,
    };
  });

  // Rank by scans desc; keep the unassigned bucket last on ties / always trailing.
  return items.sort((a, b) => {
    if (a.isUnassigned !== b.isUnassigned) return a.isUnassigned ? 1 : -1;
    return b.scans - a.scans;
  });
}
