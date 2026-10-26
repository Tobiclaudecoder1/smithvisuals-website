// Drizzle access for testimonials + reviews.
//
// authz: every function here used to run through the Supabase service-role
// client, i.e. RLS was already bypassed and authorization lived in the caller.
// Two of the old policies were nevertheless load-bearing because the *public*
// API routes call these functions unauthenticated, so they are re-implemented
// as hard filters below and must not be relaxed:
//   testimonials_public_read  -> is_active = true   (getActiveTestimonials/Featured)
//   reviews_public_read       -> status = 'approved' (getApprovedReviews)
// The unfiltered readers (getTestimonials, getReviews, getReviewStats) and every
// write are only reachable from /api/admin/* behind requireAdminApiAuth().
import { and, asc, desc, eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { reviews, testimonials } from "@/lib/db/schema";
import type { TestimonialRow, ReviewRow } from "./types";

type TestimonialDbRow = typeof testimonials.$inferSelect;
type ReviewDbRow = typeof reviews.$inferSelect;

/** Route params are untrusted strings; bigint PKs must be whole numbers. */
function rowId(id: string): number {
  const n = Number(id);
  if (!Number.isSafeInteger(n)) throw new Error(`Invalid id: ${id}`);
  return n;
}

function toTestimonial(row: TestimonialDbRow): TestimonialRow {
  return {
    id: String(row.id),
    name: row.name,
    role: row.role,
    company: row.company,
    avatar_url: row.avatarUrl,
    content: row.content,
    rating: row.rating,
    is_featured: row.isFeatured,
    is_active: row.isActive,
    sort_order: row.sortOrder,
    source: row.source,
    source_url: row.sourceUrl,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

function toReview(row: ReviewDbRow): ReviewRow {
  return {
    id: String(row.id),
    user_id: row.userId,
    name: row.name,
    email: row.email,
    avatar_url: row.avatarUrl,
    title: row.title,
    content: row.content,
    rating: row.rating,
    target_type: row.targetType as ReviewRow["target_type"],
    target_id: row.targetId,
    target_label: row.targetLabel,
    status: row.status as ReviewRow["status"],
    admin_note: row.adminNote,
    is_featured: row.isFeatured,
    created_at: row.createdAt.toISOString(),
    updated_at: row.updatedAt.toISOString(),
  };
}

/** Whitelist of writable columns — request bodies reach these unvalidated. */
function testimonialColumns(input: Partial<TestimonialRow>) {
  const out: Partial<typeof testimonials.$inferInsert> = {};
  if (input.name !== undefined) out.name = input.name;
  if (input.role !== undefined) out.role = input.role;
  if (input.company !== undefined) out.company = input.company;
  if (input.avatar_url !== undefined) out.avatarUrl = input.avatar_url;
  if (input.content !== undefined) out.content = input.content;
  if (input.rating !== undefined) out.rating = input.rating;
  if (input.is_featured !== undefined) out.isFeatured = input.is_featured;
  if (input.is_active !== undefined) out.isActive = input.is_active;
  if (input.sort_order !== undefined) out.sortOrder = input.sort_order;
  if (input.source !== undefined) out.source = input.source;
  if (input.source_url !== undefined) out.sourceUrl = input.source_url;
  return out;
}

function reviewColumns(input: Partial<ReviewRow>) {
  const out: Partial<typeof reviews.$inferInsert> = {};
  if (input.user_id !== undefined) out.userId = input.user_id;
  if (input.name !== undefined) out.name = input.name;
  if (input.email !== undefined) out.email = input.email;
  if (input.avatar_url !== undefined) out.avatarUrl = input.avatar_url;
  if (input.title !== undefined) out.title = input.title;
  if (input.content !== undefined) out.content = input.content;
  if (input.rating !== undefined) out.rating = input.rating;
  if (input.target_type !== undefined) out.targetType = input.target_type;
  if (input.target_id !== undefined) out.targetId = input.target_id;
  if (input.target_label !== undefined) out.targetLabel = input.target_label;
  if (input.status !== undefined) out.status = input.status;
  if (input.admin_note !== undefined) out.adminNote = input.admin_note;
  if (input.is_featured !== undefined) out.isFeatured = input.is_featured;
  return out;
}

// --------------- Testimonials ---------------

/** Admin-only: returns inactive rows too. Callers must be admin-guarded. */
export async function getTestimonials(): Promise<TestimonialRow[]> {
  const rows = await db
    .select()
    .from(testimonials)
    .orderBy(asc(testimonials.sortOrder), desc(testimonials.createdAt));
  return rows.map(toTestimonial);
}

export async function getActiveTestimonials(): Promise<TestimonialRow[]> {
  const rows = await db
    .select()
    .from(testimonials)
    .where(eq(testimonials.isActive, true))
    .orderBy(asc(testimonials.sortOrder), desc(testimonials.createdAt));
  return rows.map(toTestimonial);
}

export async function getFeaturedTestimonials(): Promise<TestimonialRow[]> {
  const rows = await db
    .select()
    .from(testimonials)
    .where(and(eq(testimonials.isActive, true), eq(testimonials.isFeatured, true)))
    .orderBy(asc(testimonials.sortOrder))
    .limit(6);
  return rows.map(toTestimonial);
}

export async function createTestimonial(
  testimonial: Omit<TestimonialRow, "id" | "created_at" | "updated_at">,
): Promise<TestimonialRow> {
  const [row] = await db
    .insert(testimonials)
    .values(testimonialColumns(testimonial) as typeof testimonials.$inferInsert)
    .returning();
  return toTestimonial(row);
}

export async function updateTestimonial(
  id: string,
  updates: Partial<Omit<TestimonialRow, "id" | "created_at" | "updated_at">>,
): Promise<TestimonialRow> {
  const [row] = await db
    .update(testimonials)
    .set({ ...testimonialColumns(updates), updatedAt: new Date() })
    .where(eq(testimonials.id, rowId(id)))
    .returning();
  if (!row) throw new Error("Testimonial not found");
  return toTestimonial(row);
}

export async function deleteTestimonial(id: string): Promise<void> {
  await db.delete(testimonials).where(eq(testimonials.id, rowId(id)));
}

// --------------- Reviews ---------------

/** Admin-only: returns pending/rejected rows too. Callers must be admin-guarded. */
export async function getReviews(filters?: {
  status?: string;
  target_type?: string;
  target_id?: string;
}): Promise<ReviewRow[]> {
  const where = [
    filters?.status ? eq(reviews.status, filters.status) : undefined,
    filters?.target_type ? eq(reviews.targetType, filters.target_type) : undefined,
    filters?.target_id ? eq(reviews.targetId, filters.target_id) : undefined,
  ].filter((c) => c !== undefined);
  const rows = await db
    .select()
    .from(reviews)
    .where(where.length > 0 ? and(...where) : undefined)
    .orderBy(desc(reviews.createdAt));
  return rows.map(toReview);
}

/** Public: `status = 'approved'` replaces the reviews_public_read RLS policy. */
export async function getApprovedReviews(
  targetType?: string,
  targetId?: string,
): Promise<ReviewRow[]> {
  const where = [
    eq(reviews.status, "approved"),
    targetType ? eq(reviews.targetType, targetType) : undefined,
    targetId ? eq(reviews.targetId, targetId) : undefined,
  ].filter((c) => c !== undefined);
  const rows = await db
    .select()
    .from(reviews)
    .where(and(...where))
    .orderBy(desc(reviews.createdAt));
  return rows.map(toReview);
}

/**
 * Public submission. status/admin_note/is_featured are forced, never taken from
 * the request — a submitter must not be able to self-approve or self-feature.
 */
export async function createReview(
  review: Omit<ReviewRow, "id" | "created_at" | "updated_at" | "status" | "admin_note" | "is_featured">,
): Promise<ReviewRow> {
  const [row] = await db
    .insert(reviews)
    .values({
      ...(reviewColumns(review) as typeof reviews.$inferInsert),
      status: "pending",
      adminNote: null,
      isFeatured: false,
    })
    .returning();
  return toReview(row);
}

export async function updateReview(
  id: string,
  updates: Partial<Omit<ReviewRow, "id" | "created_at" | "updated_at">>,
): Promise<ReviewRow> {
  const [row] = await db
    .update(reviews)
    .set({ ...reviewColumns(updates), updatedAt: new Date() })
    .where(eq(reviews.id, rowId(id)))
    .returning();
  if (!row) throw new Error("Review not found");
  return toReview(row);
}

export async function deleteReview(id: string): Promise<void> {
  await db.delete(reviews).where(eq(reviews.id, rowId(id)));
}

export async function getReviewStats(): Promise<{
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  averageRating: number;
}> {
  // One full-table scan of two small columns, counted in JS — same as
  // before. Switch to a grouped count() if reviews ever gets large.
  const rows = await db
    .select({ status: reviews.status, rating: reviews.rating })
    .from(reviews);
  const approved = rows.filter((r) => r.status === "approved");
  const avgRating = approved.length > 0
    ? approved.reduce((sum, r) => sum + r.rating, 0) / approved.length
    : 0;
  return {
    total: rows.length,
    pending: rows.filter((r) => r.status === "pending").length,
    approved: approved.length,
    rejected: rows.filter((r) => r.status === "rejected").length,
    averageRating: Math.round(avgRating * 10) / 10,
  };
}
