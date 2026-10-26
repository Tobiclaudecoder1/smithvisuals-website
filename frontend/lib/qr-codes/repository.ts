import { and, desc, eq, gte, isNotNull, ne, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { qrCodes, qrScans } from "@/lib/db/schema";
import { isValidSlug, randomSlug, slugify } from "./slug";
import type {
  QrCodeCreateInput,
  QrCodeRow,
  QrCodeUpdateInput,
  QrCodeWithStats,
  QrScanRow,
} from "./types";

/**
 * Authorization: every caller is either an `/admin/**` server component behind
 * the admin layout guard, or `app/q/[slug]/route.ts` (the public redirect, which
 * only reads one row by slug and appends a scan). The old code used the
 * service-role client and `qr_codes`/`qr_scans` had a service-role-only RLS
 * policy, so RLS was already bypassed — a 1:1 query swap is safe. The public
 * redirect keeps its own `is_active` check (see getQrCodeBySlug's caller).
 */

function toQrCodeRow(r: typeof qrCodes.$inferSelect): QrCodeRow {
  return {
    id: r.id,
    created_at: r.createdAt.toISOString(),
    updated_at: r.updatedAt.toISOString(),
    created_by: r.createdBy,
    slug: r.slug,
    title: r.title,
    description: r.description,
    campaign: r.campaign,
    target_url: r.targetUrl,
    is_active: r.isActive,
    fg_color: r.fgColor,
    bg_color: r.bgColor,
    margin: r.margin,
    error_correction: r.errorCorrection as QrCodeRow["error_correction"],
  };
}

function toQrScanRow(r: typeof qrScans.$inferSelect): QrScanRow {
  return {
    id: r.id,
    qr_code_id: r.qrCodeId,
    scanned_at: r.scannedAt.toISOString(),
    user_agent: r.userAgent,
    referrer_url: r.referrerUrl,
    referrer_host: r.referrerHost,
    device_type: r.deviceType,
    browser: r.browser,
    os: r.os,
  };
}

// --------------- Read ---------------

export async function getQrCodes(): Promise<QrCodeRow[]> {
  const rows = await db.select().from(qrCodes).orderBy(desc(qrCodes.createdAt));
  return rows.map(toQrCodeRow);
}

/** All QR codes with their aggregated scan counts + last scan time. */
export async function getQrCodesWithStats(): Promise<QrCodeWithStats[]> {
  const rows = await db
    .select({
      code: qrCodes,
      scanCount: sql<number>`count(${qrScans.id})::int`,
      lastScannedAt: sql<Date | null>`max(${qrScans.scannedAt})`,
    })
    .from(qrCodes)
    .leftJoin(qrScans, eq(qrScans.qrCodeId, qrCodes.id))
    .groupBy(qrCodes.id)
    .orderBy(desc(qrCodes.createdAt));

  return rows.map(({ code, scanCount, lastScannedAt }) => ({
    ...toQrCodeRow(code),
    scan_count: scanCount,
    last_scanned_at: lastScannedAt ? new Date(lastScannedAt).toISOString() : null,
  }));
}

/** Distinct, non-empty campaign names already in use (sorted A→Z). */
export async function getCampaignNames(): Promise<string[]> {
  const rows = await db
    .selectDistinct({ campaign: qrCodes.campaign })
    .from(qrCodes)
    .where(isNotNull(qrCodes.campaign));
  const set = new Set<string>();
  for (const row of rows) {
    const name = row.campaign?.trim();
    if (name) set.add(name);
  }
  return [...set].sort((a, b) => a.localeCompare(b, "de"));
}

export async function getQrCodeById(id: string): Promise<QrCodeRow | null> {
  const [row] = await db.select().from(qrCodes).where(eq(qrCodes.id, id)).limit(1);
  return row ? toQrCodeRow(row) : null;
}

export async function getQrCodeBySlug(slug: string): Promise<QrCodeRow | null> {
  const [row] = await db.select().from(qrCodes).where(eq(qrCodes.slug, slug)).limit(1);
  return row ? toQrCodeRow(row) : null;
}

export async function getScansForCode(qrCodeId: string): Promise<QrScanRow[]> {
  const rows = await db
    .select()
    .from(qrScans)
    .where(eq(qrScans.qrCodeId, qrCodeId))
    .orderBy(desc(qrScans.scannedAt))
    .limit(100000);
  return rows.map(toQrScanRow);
}

export async function getAllScans(sinceIso?: string): Promise<QrScanRow[]> {
  const rows = await db
    .select()
    .from(qrScans)
    .where(sinceIso ? gte(qrScans.scannedAt, new Date(sinceIso)) : undefined)
    .orderBy(desc(qrScans.scannedAt))
    .limit(100000);
  return rows.map(toQrScanRow);
}

// --------------- Slug helpers ---------------

/** Returns true if no other QR code (besides exceptId) uses this slug. */
export async function isSlugAvailable(slug: string, exceptId?: string): Promise<boolean> {
  const rows = await db
    .select({ id: qrCodes.id })
    .from(qrCodes)
    .where(
      exceptId
        ? and(eq(qrCodes.slug, slug), ne(qrCodes.id, exceptId))
        : eq(qrCodes.slug, slug),
    )
    .limit(1);
  return rows.length === 0;
}

/** Build a unique slug from a desired value (falls back to random suffixes). */
async function ensureUniqueSlug(desired: string, exceptId?: string): Promise<string> {
  const base = isValidSlug(desired) ? desired : slugify(desired) || randomSlug();
  let candidate = base.slice(0, 64);
  let attempt = 0;
  while (!(await isSlugAvailable(candidate, exceptId))) {
    attempt += 1;
    candidate = `${base.slice(0, 56)}-${randomSlug(4)}`;
    if (attempt > 8) {
      candidate = randomSlug(10);
      break;
    }
  }
  return candidate;
}

// --------------- Create / Update / Delete ---------------

export async function createQrCode(
  input: QrCodeCreateInput,
  createdBy: string | null,
): Promise<QrCodeRow> {
  const slug = await ensureUniqueSlug(input.slug?.trim() || input.title);

  const [row] = await db
    .insert(qrCodes)
    .values({
      slug,
      title: input.title.trim(),
      description: input.description?.trim() || null,
      campaign: input.campaign?.trim() || null,
      targetUrl: input.target_url.trim(),
      isActive: input.is_active ?? true,
      fgColor: input.fg_color ?? "#000000",
      bgColor: input.bg_color ?? "#FFFFFF",
      margin: input.margin ?? 2,
      errorCorrection: input.error_correction ?? "M",
      createdBy,
    })
    .returning();
  return toQrCodeRow(row);
}

/**
 * Create many QR codes in one go. Each entry gets its own unique slug.
 * Returns the created rows; a per-entry error aborts the whole batch is avoided —
 * instead failures are collected so partial success is reported to the caller.
 */
export async function createQrCodesBatch(
  inputs: QrCodeCreateInput[],
  createdBy: string | null,
): Promise<{ created: QrCodeRow[]; errors: { index: number; title: string; message: string }[] }> {
  const created: QrCodeRow[] = [];
  const errors: { index: number; title: string; message: string }[] = [];

  for (let i = 0; i < inputs.length; i++) {
    try {
      created.push(await createQrCode(inputs[i], createdBy));
    } catch (err: unknown) {
      errors.push({
        index: i,
        title: inputs[i].title,
        message: err instanceof Error ? err.message : "Unbekannter Fehler",
      });
    }
  }

  return { created, errors };
}

export async function updateQrCode(
  id: string,
  updates: QrCodeUpdateInput,
): Promise<QrCodeRow> {
  const patch: Partial<typeof qrCodes.$inferInsert> = {};
  if (updates.title !== undefined) patch.title = updates.title.trim();
  if (updates.target_url !== undefined) patch.targetUrl = updates.target_url.trim();
  if (updates.description !== undefined)
    patch.description = updates.description?.trim() || null;
  if (updates.campaign !== undefined) patch.campaign = updates.campaign?.trim() || null;
  if (updates.is_active !== undefined) patch.isActive = updates.is_active;
  if (updates.fg_color !== undefined) patch.fgColor = updates.fg_color;
  if (updates.bg_color !== undefined) patch.bgColor = updates.bg_color;
  if (updates.margin !== undefined) patch.margin = updates.margin;
  if (updates.error_correction !== undefined)
    patch.errorCorrection = updates.error_correction;
  if (updates.slug !== undefined) {
    patch.slug = await ensureUniqueSlug(updates.slug.trim(), id);
  }

  const [row] = await db
    .update(qrCodes)
    .set({ ...patch, updatedAt: new Date() })
    .where(eq(qrCodes.id, id))
    .returning();
  if (!row) throw new Error(`QR code ${id} not found`);
  return toQrCodeRow(row);
}

export async function deleteQrCode(id: string): Promise<void> {
  await db.delete(qrCodes).where(eq(qrCodes.id, id));
}

// --------------- Scan recording ---------------

export type QrScanInput = Omit<QrScanRow, "id" | "scanned_at">;

export async function recordScan(input: QrScanInput): Promise<void> {
  await db.insert(qrScans).values({
    qrCodeId: input.qr_code_id,
    userAgent: input.user_agent,
    referrerUrl: input.referrer_url,
    referrerHost: input.referrer_host,
    deviceType: input.device_type,
    browser: input.browser,
    os: input.os,
  });
}
