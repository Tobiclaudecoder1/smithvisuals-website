import { and, arrayContains, asc, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  newsletterSubscribers,
  newsletterCategories,
  newsletterCampaigns,
} from "@/lib/db/schema";
import { toCols, toRow, toRows } from "@/lib/db/rows";

// ─── Types ────────────────────────────────────────────────────────────────────

export type NewsletterSubscriber = {
  id: number;
  email: string;
  name: string | null;
  user_id: string | null;
  categories: string[];
  status: "active" | "unsubscribed" | "bounced";
  source: string | null;
  subscribed_at: string;
  unsubscribed_at: string | null;
  created_at: string;
};

export type NewsletterCategory = {
  id: number;
  key: string;
  name: string;
  description: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
};

export type NewsletterCampaign = {
  id: number;
  title: string;
  subject: string;
  preview_text: string | null;
  body_html: string;
  body_text: string | null;
  categories: string[];
  status: "draft" | "scheduled" | "sending" | "sent" | "cancelled";
  scheduled_at: string | null;
  sent_at: string | null;
  sent_count: number;
  created_at: string;
  updated_at: string;
};

export type SubscribeResult =
  | { ok: true }
  | { ok: false; alreadySubscribed: true }
  | { ok: false; error: string };

const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));

// ─── Subscribers ──────────────────────────────────────────────────────────────

export async function subscribeNewsletter(
  email: string,
  name?: string,
  userId?: string,
  categories?: string[],
  source?: string,
): Promise<SubscribeResult> {
  const existing = await getSubscriberByEmail(email);

  if (existing) {
    if (existing.status === "active") {
      return { ok: false, alreadySubscribed: true };
    }
    // Re-activate unsubscribed or bounced subscriber
    try {
      await db
        .update(newsletterSubscribers)
        .set({
          status: "active",
          name: name ?? existing.name,
          userId: userId ?? existing.user_id,
          categories: categories ?? existing.categories,
          source: source ?? existing.source,
          subscribedAt: new Date(),
          unsubscribedAt: null,
        })
        .where(eq(newsletterSubscribers.id, existing.id));
    } catch (e) {
      return { ok: false, error: msg(e) };
    }
    return { ok: true };
  }

  // New subscriber
  try {
    await db.insert(newsletterSubscribers).values({
      email: email.toLowerCase().trim(),
      name: name ?? null,
      userId: userId ?? null,
      categories: categories ?? [],
      source: source ?? null,
    });
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
  return { ok: true };
}

export async function unsubscribeByEmail(email: string): Promise<{ ok: boolean; error?: string }> {
  try {
    await db
      .update(newsletterSubscribers)
      .set({ status: "unsubscribed", unsubscribedAt: new Date() })
      .where(eq(newsletterSubscribers.email, email.toLowerCase().trim()));
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
  return { ok: true };
}

export async function getSubscriberByEmail(email: string): Promise<NewsletterSubscriber | null> {
  try {
    const [row] = await db
      .select()
      .from(newsletterSubscribers)
      .where(eq(newsletterSubscribers.email, email.toLowerCase().trim()))
      .limit(1);
    return row ? toRow<NewsletterSubscriber>(row) : null;
  } catch (error) {
    console.error("[newsletter] getSubscriberByEmail failed", error);
    return null;
  }
}

export async function listSubscribers(filters?: {
  status?: string;
  search?: string;
  category?: string;
}): Promise<NewsletterSubscriber[]> {
  try {
    const search = filters?.search;
    const rows = await db
      .select()
      .from(newsletterSubscribers)
      .where(
        and(
          filters?.status ? eq(newsletterSubscribers.status, filters.status) : undefined,
          search
            ? or(
                ilike(newsletterSubscribers.email, `%${search}%`),
                ilike(newsletterSubscribers.name, `%${search}%`),
              )
            : undefined,
          filters?.category
            ? arrayContains(newsletterSubscribers.categories, [filters.category])
            : undefined,
        ),
      )
      .orderBy(desc(newsletterSubscribers.createdAt));
    return toRows<NewsletterSubscriber>(rows);
  } catch (error) {
    console.error("[newsletter] listSubscribers failed", error);
    return [];
  }
}

export async function getSubscriberCount(status?: string): Promise<number> {
  try {
    const [row] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(newsletterSubscribers)
      .where(status ? eq(newsletterSubscribers.status, status) : undefined);
    return row?.count ?? 0;
  } catch (error) {
    console.error("[newsletter] getSubscriberCount failed", error);
    return 0;
  }
}

export async function updateSubscriber(
  id: number,
  data: Partial<Pick<NewsletterSubscriber, "status" | "name" | "categories" | "source">>,
): Promise<{ ok: boolean; error?: string }> {
  const updateData: Record<string, unknown> = { ...data };
  if (data.status === "unsubscribed") {
    updateData.unsubscribed_at = new Date().toISOString();
  }
  const cols = toCols(newsletterSubscribers, updateData);
  if (Object.keys(cols).length === 0) return { ok: true };
  try {
    await db.update(newsletterSubscribers).set(cols).where(eq(newsletterSubscribers.id, id));
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
  return { ok: true };
}

export async function deleteSubscriber(id: number): Promise<{ ok: boolean; error?: string }> {
  try {
    await db.delete(newsletterSubscribers).where(eq(newsletterSubscribers.id, id));
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
  return { ok: true };
}

// ─── Categories ───────────────────────────────────────────────────────────────

export async function listCategories(): Promise<NewsletterCategory[]> {
  try {
    const rows = await db
      .select()
      .from(newsletterCategories)
      .where(eq(newsletterCategories.isActive, true))
      .orderBy(asc(newsletterCategories.sortOrder));
    return toRows<NewsletterCategory>(rows);
  } catch (error) {
    console.error("[newsletter] listCategories failed", error);
    return [];
  }
}

export async function listAllCategories(): Promise<NewsletterCategory[]> {
  try {
    const rows = await db
      .select()
      .from(newsletterCategories)
      .orderBy(asc(newsletterCategories.sortOrder));
    return toRows<NewsletterCategory>(rows);
  } catch (error) {
    console.error("[newsletter] listAllCategories failed", error);
    return [];
  }
}

export async function createCategory(data: {
  key: string;
  name: string;
  description?: string;
  is_active?: boolean;
  sort_order?: number;
}): Promise<{ ok: boolean; data?: NewsletterCategory; error?: string }> {
  try {
    const [created] = await db
      .insert(newsletterCategories)
      .values(toCols(newsletterCategories, data) as typeof newsletterCategories.$inferInsert)
      .returning();
    return { ok: true, data: toRow<NewsletterCategory>(created) };
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
}

export async function updateCategory(
  id: number,
  data: Partial<Pick<NewsletterCategory, "name" | "description" | "is_active" | "sort_order">>,
): Promise<{ ok: boolean; error?: string }> {
  const cols = toCols(newsletterCategories, data);
  if (Object.keys(cols).length === 0) return { ok: true };
  try {
    await db.update(newsletterCategories).set(cols).where(eq(newsletterCategories.id, id));
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
  return { ok: true };
}

export async function deleteCategory(id: number): Promise<{ ok: boolean; error?: string }> {
  try {
    await db.delete(newsletterCategories).where(eq(newsletterCategories.id, id));
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
  return { ok: true };
}

// ─── Campaigns ────────────────────────────────────────────────────────────────

export async function createCampaign(data: {
  title: string;
  subject: string;
  preview_text?: string;
  body_html?: string;
  body_text?: string;
  categories?: string[];
  scheduled_at?: string;
}): Promise<{ ok: boolean; data?: NewsletterCampaign; error?: string }> {
  try {
    const [created] = await db
      .insert(newsletterCampaigns)
      .values(
        toCols(newsletterCampaigns, {
          ...data,
          body_html: data.body_html ?? "",
          categories: data.categories ?? [],
        }) as typeof newsletterCampaigns.$inferInsert,
      )
      .returning();
    return { ok: true, data: toRow<NewsletterCampaign>(created) };
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
}

export async function updateCampaign(
  id: number,
  data: Partial<
    Pick<
      NewsletterCampaign,
      | "title"
      | "subject"
      | "preview_text"
      | "body_html"
      | "body_text"
      | "categories"
      | "status"
      | "scheduled_at"
      | "sent_at"
      | "sent_count"
    >
  >,
): Promise<{ ok: boolean; error?: string }> {
  try {
    await db
      .update(newsletterCampaigns)
      .set({ ...toCols(newsletterCampaigns, data), updatedAt: new Date() })
      .where(eq(newsletterCampaigns.id, id));
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
  return { ok: true };
}

export async function deleteCampaign(id: number): Promise<{ ok: boolean; error?: string }> {
  try {
    await db.delete(newsletterCampaigns).where(eq(newsletterCampaigns.id, id));
  } catch (e) {
    return { ok: false, error: msg(e) };
  }
  return { ok: true };
}

export async function listCampaigns(): Promise<NewsletterCampaign[]> {
  try {
    const rows = await db
      .select()
      .from(newsletterCampaigns)
      .orderBy(desc(newsletterCampaigns.createdAt));
    return toRows<NewsletterCampaign>(rows);
  } catch (error) {
    console.error("[newsletter] listCampaigns failed", error);
    return [];
  }
}

export async function getCampaignById(id: number): Promise<NewsletterCampaign | null> {
  try {
    const [row] = await db
      .select()
      .from(newsletterCampaigns)
      .where(eq(newsletterCampaigns.id, id))
      .limit(1);
    return row ? toRow<NewsletterCampaign>(row) : null;
  } catch (error) {
    console.error("[newsletter] getCampaignById failed", error);
    return null;
  }
}
