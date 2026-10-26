import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { revalidateContactRoutes } from "@/lib/contact/cache";
import {
  getContactRequestByPublicId,
  getContactFormByKey,
  insertContactMessage,
  listMessagesByRequestRowId,
} from "@/lib/contact/repository";
import { normalizeMessageAttachments, normalizeStatus, splitEmails } from "@/lib/contact/utils";
import { resolveEmailSettings } from "@/lib/contact/email-settings";
import { getSmtpConfigFromDb, sendMail } from "@/lib/email/smtp";
import { ticketReplyHtml } from "@/lib/email/templates";
import { getEmailTemplateParts } from "@/lib/email/template-cache";
import { db } from "@/lib/db/client";
import { contactRequests } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { resolveSiteUrlOrNull } from "@/lib/site-url";

type UpdateStatusBody = {
  status?: string;
};

type SendMessageBody = {
  message?: string;
  isInternal?: boolean;
  attachments?: unknown;
};


export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const requestId = id.trim().toLowerCase();

  const requestRow = await getContactRequestByPublicId(requestId);
  if (!requestRow) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  const messages = await listMessagesByRequestRowId(requestRow.id, true);

  return NextResponse.json({ ok: true, request: requestRow, messages });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let payload: UpdateStatusBody;
  try {
    payload = (await request.json()) as UpdateStatusBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const normalizedStatus = normalizeStatus(payload.status);
  if (!normalizedStatus) {
    return NextResponse.json(
      { error: "Invalid status." },
      { status: 400 },
    );
  }

  const { id } = await params;
  const requestId = id.trim().toLowerCase();

  let updated: { request_id: string; status: string } | undefined;
  try {
    [updated] = await db
      .update(contactRequests)
      .set({
        status: normalizedStatus,
        closedAt: normalizedStatus === "closed" ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(contactRequests.requestId, requestId))
      .returning({
        request_id: contactRequests.requestId,
        status: contactRequests.status,
      });
  } catch (error) {
    console.error("[contact] failed to update ticket status:", error);
  }

  if (!updated) {
    return NextResponse.json({ error: "Failed to update status." }, { status: 500 });
  }

  revalidateContactRoutes(requestId);

  return NextResponse.json({ ok: true, request: updated });
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const requestId = id.trim().toLowerCase();

  try {
    // Messages cascade-delete via FK constraint
    await db.delete(contactRequests).where(eq(contactRequests.requestId, requestId));
  } catch (error) {
    console.error("[contact] failed to delete ticket:", error);
    return NextResponse.json({ error: "Failed to delete ticket." }, { status: 500 });
  }

  revalidateContactRoutes(requestId);

  return NextResponse.json({ ok: true });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminUserId = (await getCurrentUser())?.id ?? null;

  let payload: SendMessageBody;
  try {
    payload = (await request.json()) as SendMessageBody;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const message = typeof payload.message === "string" ? payload.message.trim() : "";
  const attachments = normalizeMessageAttachments(payload.attachments);
  if (!message && attachments.length === 0) {
    return NextResponse.json(
      { error: "Message or attachment is required." },
      { status: 400 },
    );
  }

  const { id } = await params;
  const requestId = id.trim().toLowerCase();

  const requestRow = await getContactRequestByPublicId(requestId);
  if (!requestRow) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  let savedMessage;
  try {
    savedMessage = await insertContactMessage({
      requestRowId: requestRow.id,
      senderType: "admin",
      senderUserId: adminUserId,
      message: message || "Datei-Anhang",
      isInternal: payload.isInternal === true,
      meta: { source: "admin_reply", attachments },
    });
  } catch (error) {
    console.error("[contact] failed to create admin reply:", error);
    return NextResponse.json({ error: "Failed to create message." }, { status: 500 });
  }

  // Send email notification to customer (skip internal notes)
  // Uses per-form email settings with global fallback
  let emailSent: boolean | null = null;
  if (!payload.isInternal) {
    try {
      const formTemplate = requestRow.form_key
        ? await getContactFormByKey(requestRow.form_key, false)
        : null;
      const [smtpConfig, parts, emailSettings] = await Promise.all([
        getSmtpConfigFromDb(),
        getEmailTemplateParts(),
        resolveEmailSettings(formTemplate?.email_settings ?? null),
      ]);
      if (smtpConfig.enabled) {
        const ticketSubject = requestRow.subject ?? "Deine Anfrage";
        const prefix = emailSettings.adminSubjectPrefix || "NEUE NACHRICHT";
        const ccAddresses = splitEmails(emailSettings.adminCc);
        const bccAddresses = splitEmails(emailSettings.adminBcc);

        // 1. Send reply to customer
        if (emailSettings.sendReplyToCustomer && requestRow.customer_email) {
          await sendMail({
            to: requestRow.customer_email,
            subject: `Re: ${ticketSubject} [${requestRow.request_id}]`,
            html: ticketReplyHtml({
              recipientName: requestRow.customer_name ?? null,
              senderLabel: smtpConfig.senderName ?? "Support Team",
              subject: ticketSubject,
              message,
              requestId: requestRow.request_id,
              customerEmail: requestRow.customer_email ?? null,
              siteUrl: await resolveSiteUrlOrNull(),
              parts,
            }),
          });
          emailSent = true;
        }

        // 2. Send copy to admin SMTP email
        if (emailSettings.sendReplyCopyToAdmin && smtpConfig.email) {
          sendMail({
            to: smtpConfig.email,
            cc: ccAddresses.length > 0 ? ccAddresses.join(", ") : undefined,
            bcc: bccAddresses.length > 0 ? bccAddresses.join(", ") : undefined,
            subject: `${prefix}: Re: ${ticketSubject} [${requestRow.request_id}]`,
            html: ticketReplyHtml({
              recipientName: "Admin",
              senderLabel: `Antwort an ${requestRow.customer_name ?? requestRow.customer_email ?? "Kunde"}`,
              subject: ticketSubject,
              message,
              requestId: requestRow.request_id,
              parts,
            }),
          }).catch((err) => console.error("[SMTP] Admin copy failed:", err));
        }
      }
    } catch (error) {
      console.error("[contact] admin reply email failed:", error);
      emailSent = false;
    }
  }

  revalidateContactRoutes(requestId);

  return NextResponse.json({ ok: true, message: savedMessage, emailSent });
}
