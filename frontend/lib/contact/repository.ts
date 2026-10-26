import { and, asc, desc, eq, or, sql } from "drizzle-orm";
import { db } from "@/lib/db/client";
import {
  contactFormTemplates,
  contactRequestMessages,
  contactRequests,
} from "@/lib/db/schema";
import type {
  ContactFormTemplate,
  ContactRequestMessageRow,
  ContactRequestRow,
} from "./types";
import { normalizeFields, parseEmailSettings } from "./utils";

const templateColumns = {
  id: contactFormTemplates.id,
  key: contactFormTemplates.key,
  name: contactFormTemplates.name,
  description: contactFormTemplates.description,
  submit_label: contactFormTemplates.submitLabel,
  success_message: contactFormTemplates.successMessage,
  fields: contactFormTemplates.fields,
  is_active: contactFormTemplates.isActive,
  sort_order: contactFormTemplates.sortOrder,
  email_settings: contactFormTemplates.emailSettings,
};

const requestColumns = {
  id: contactRequests.id,
  request_id: contactRequests.requestId,
  form_template_id: contactRequests.formTemplateId,
  form_key: contactRequests.formKey,
  user_id: contactRequests.userId,
  customer_name: contactRequests.customerName,
  customer_email: contactRequests.customerEmail,
  subject: contactRequests.subject,
  status: contactRequests.status,
  payload: contactRequests.payload,
  last_message_at: contactRequests.lastMessageAt,
  created_at: contactRequests.createdAt,
  updated_at: contactRequests.updatedAt,
  closed_at: contactRequests.closedAt,
};

const messageColumns = {
  id: contactRequestMessages.id,
  request_row_id: contactRequestMessages.requestRowId,
  sender_type: contactRequestMessages.senderType,
  sender_user_id: contactRequestMessages.senderUserId,
  message: contactRequestMessages.message,
  is_internal: contactRequestMessages.isInternal,
  meta: contactRequestMessages.meta,
  created_at: contactRequestMessages.createdAt,
};

const iso = (value: Date | null) => (value ? value.toISOString() : null);

function normalizeTemplateRow(row: Record<string, unknown>): ContactFormTemplate {
  return {
    id: Number(row.id),
    key: String(row.key ?? ""),
    name: String(row.name ?? row.key ?? ""),
    description: (row.description as string | null) ?? null,
    submit_label:
      typeof row.submit_label === "string" && row.submit_label.trim()
        ? row.submit_label
        : "Anfrage senden",
    success_message:
      typeof row.success_message === "string" && row.success_message.trim()
        ? row.success_message
        : "Danke! Wir melden uns schnellstmöglich bei dir.",
    fields: normalizeFields(row.fields),
    is_active: row.is_active !== false,
    sort_order: Number(row.sort_order ?? 0),
    email_settings: parseEmailSettings(row.email_settings),
  };
}

/** The row shape a `db.select(columns)` yields, nullability included. */
type SelectedRow<C> = {
  [K in keyof C]: C[K] extends { _: { data: infer D; notNull: infer N } }
    ? N extends true
      ? D
      : D | null
    : never;
};

type RawRequestRow = SelectedRow<typeof requestColumns>;

function normalizeRequestRow(row: RawRequestRow): ContactRequestRow {
  return {
    ...row,
    status: row.status as ContactRequestRow["status"],
    payload: (row.payload ?? {}) as Record<string, unknown>,
    last_message_at: iso(row.last_message_at)!,
    created_at: iso(row.created_at)!,
    updated_at: iso(row.updated_at)!,
    closed_at: iso(row.closed_at),
  };
}

type RawMessageRow = SelectedRow<typeof messageColumns>;

function normalizeMessageRow(row: RawMessageRow): ContactRequestMessageRow {
  return {
    ...row,
    sender_type: row.sender_type as ContactRequestMessageRow["sender_type"],
    meta:
      row.meta && typeof row.meta === "object" && !Array.isArray(row.meta)
        ? (row.meta as Record<string, unknown>)
        : {},
    created_at: iso(row.created_at)!,
  };
}

export async function getContactFormByKey(
  key: string,
  onlyActive = true,
): Promise<ContactFormTemplate | null> {
  try {
    const [row] = await db
      .select(templateColumns)
      .from(contactFormTemplates)
      .where(
        onlyActive
          ? and(
              eq(contactFormTemplates.key, key),
              eq(contactFormTemplates.isActive, true),
            )
          : eq(contactFormTemplates.key, key),
      )
      .limit(1);

    return row ? normalizeTemplateRow(row) : null;
  } catch (error) {
    console.error(`[contact] getContactFormByKey(${key}) failed:`, error);
    return null;
  }
}

export async function listContactForms(): Promise<ContactFormTemplate[]> {
  try {
    const rows = await db
      .select(templateColumns)
      .from(contactFormTemplates)
      .orderBy(asc(contactFormTemplates.sortOrder), asc(contactFormTemplates.createdAt));

    return rows.map(normalizeTemplateRow);
  } catch (error) {
    console.error("[contact] listContactForms failed:", error);
    return [];
  }
}

export async function getContactRequestByPublicId(
  requestId: string,
): Promise<ContactRequestRow | null> {
  try {
    const [row] = await db
      .select(requestColumns)
      .from(contactRequests)
      .where(eq(contactRequests.requestId, requestId))
      .limit(1);

    return row ? normalizeRequestRow(row) : null;
  } catch (error) {
    console.error(`[contact] getContactRequestByPublicId(${requestId}) failed:`, error);
    return null;
  }
}

/**
 * Tickets, newest activity first.
 *
 * `ownedBy` reimplements the dropped `contact_requests_owner_read` RLS policy
 * (`user_id = auth.uid()`), plus the guest-ticket claim path via a *verified*
 * session email — see ticketClaimEmail(). Omit it only where the caller is
 * already admin-gated.
 */
export async function listContactRequests(options: {
  limit: number;
  ownedBy?: { userId: string; email: string | null };
}): Promise<ContactRequestRow[]> {
  const owner = options.ownedBy;
  try {
    const rows = await db
      .select(requestColumns)
      .from(contactRequests)
      .where(
        owner
          ? or(
              eq(contactRequests.userId, owner.userId),
              ...(owner.email
                ? [sql`lower(${contactRequests.customerEmail}) = ${owner.email}`]
                : []),
            )
          : undefined,
      )
      .orderBy(desc(contactRequests.lastMessageAt))
      .limit(options.limit);

    return rows.map(normalizeRequestRow);
  } catch (error) {
    console.error("[contact] listContactRequests failed:", error);
    return [];
  }
}

/**
 * Attach a still-unowned guest ticket to `userId`. Returns true when this call
 * (or an earlier one by the same user) owns it.
 *
 * The WHERE clause *is* the authorization, evaluated atomically by Postgres so
 * two racing claims cannot both win: only a ticket that nobody owns yet and
 * that was filed under exactly this address can be adopted. The caller must
 * additionally have proven possession of the claim token — see lib/contact/claim.ts.
 */
export async function claimContactRequestForUser(
  requestId: string,
  userId: string,
  email: string,
): Promise<boolean> {
  try {
    const claimed = await db
      .update(contactRequests)
      .set({ userId, updatedAt: new Date() })
      .where(
        and(
          eq(contactRequests.requestId, requestId),
          sql`${contactRequests.userId} is null`,
          sql`lower(${contactRequests.customerEmail}) = ${email}`,
        ),
      )
      .returning({ id: contactRequests.id });

    if (claimed.length > 0) return true;

    // Idempotent: re-opening the link after a successful claim is not a failure.
    const [existing] = await db
      .select({ user_id: contactRequests.userId })
      .from(contactRequests)
      .where(eq(contactRequests.requestId, requestId))
      .limit(1);

    return existing?.user_id === userId;
  } catch (error) {
    console.error(`[contact] claimContactRequestForUser(${requestId}) failed:`, error);
    return false;
  }
}

export async function listMessagesByRequestRowId(
  requestRowId: number,
  includeInternal = false,
): Promise<ContactRequestMessageRow[]> {
  try {
    const rows = await db
      .select(messageColumns)
      .from(contactRequestMessages)
      .where(
        includeInternal
          ? eq(contactRequestMessages.requestRowId, requestRowId)
          : and(
              eq(contactRequestMessages.requestRowId, requestRowId),
              eq(contactRequestMessages.isInternal, false),
            ),
      )
      .orderBy(asc(contactRequestMessages.createdAt));

    return rows.map(normalizeMessageRow);
  } catch (error) {
    console.error(
      `[contact] listMessagesByRequestRowId(${requestRowId}) failed:`,
      error,
    );
    return [];
  }
}

/**
 * Insert a thread message and touch its parent request.
 *
 * The touch replicates the legacy `contact_request_messages_touch_request`
 * trigger (last_message_at / updated_at / status transitions) in app code — the
 * plain-Postgres schema currently carries none of the 22 legacy triggers. Delete
 * the second statement if those ever come back in a migration.
 */
export async function insertContactMessage(values: {
  requestRowId: number;
  senderType: ContactRequestMessageRow["sender_type"];
  senderUserId: string | null;
  message: string;
  isInternal?: boolean;
  meta?: Record<string, unknown>;
}): Promise<ContactRequestMessageRow> {
  const [row] = await db
    .insert(contactRequestMessages)
    .values({
      requestRowId: values.requestRowId,
      senderType: values.senderType,
      senderUserId: values.senderUserId,
      message: values.message,
      isInternal: values.isInternal ?? false,
      meta: values.meta ?? {},
    })
    .returning(messageColumns);

  await db
    .update(contactRequests)
    .set({
      lastMessageAt: row.created_at,
      updatedAt: new Date(),
      status: sql`case
        when ${values.senderType} = 'admin' and ${contactRequests.status} <> 'closed' then 'answered'
        when ${values.senderType} = 'user' and ${contactRequests.status} = 'answered' then 'in_progress'
        else ${contactRequests.status}
      end`,
    })
    .where(eq(contactRequests.id, values.requestRowId));

  return normalizeMessageRow(row);
}

/** Create a contact request from a public form submission. */
export async function insertContactRequest(values: {
  formTemplateId: number;
  formKey: string;
  userId: string | null;
  customerName: string | null;
  customerEmail: string | null;
  subject: string | null;
  payload: Record<string, unknown>;
}): Promise<{ id: number; request_id: string }> {
  const [row] = await db
    .insert(contactRequests)
    .values({ ...values, status: "open" })
    .returning({ id: contactRequests.id, request_id: contactRequests.requestId });

  return row;
}
