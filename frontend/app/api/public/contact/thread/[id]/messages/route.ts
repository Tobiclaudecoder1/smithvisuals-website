import { NextResponse } from "next/server";
import { revalidateContactRoutes } from "@/lib/contact/cache";
import {
  getContactRequestByPublicId,
  getContactFormByKey,
  insertContactMessage,
} from "@/lib/contact/repository";
import { normalizeMessageAttachments, splitEmails, ticketClaimEmail } from "@/lib/contact/utils";
import { resolveEmailSettings } from "@/lib/contact/email-settings";
import { getSmtpConfigFromDb, sendMail } from "@/lib/email/smtp";
import { ticketReplyHtml, contactConfirmationHtml } from "@/lib/email/templates";
import { getEmailTemplateParts } from "@/lib/email/template-cache";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { resolveSiteUrlOrNull } from "@/lib/site-url";

type UserMessageBody = {
  message?: string;
  attachments?: unknown;
};

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  // Einmal pro Request aufloesen: die E-Mail-Callbacks unten sind `.then`-
  // Handler und damit nicht async.
  const siteUrl = await resolveSiteUrlOrNull();
  const limited = await rateLimitGuard({ route: "public/contact/thread/messages", maxAttempts: 10, windowSeconds: 600, blockDurationSeconds: 1800 });
  if (limited) return limited;

  let payload: UserMessageBody;
  try {
    payload = (await request.json()) as UserMessageBody;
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

  const sessionUser = await getCurrentUser();
  const userId = sessionUser?.id ?? null;
  // Verified addresses only — see ticketClaimEmail().
  const userEmail = ticketClaimEmail(sessionUser);

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const requestId = id.trim().toLowerCase();

  const existingRequest = await getContactRequestByPublicId(requestId);

  if (!existingRequest) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  const existingCustomerEmail =
    typeof existingRequest.customer_email === "string"
      ? existingRequest.customer_email.toLowerCase()
      : null;

  const canAccess =
    existingRequest.user_id === userId ||
    (Boolean(userEmail) &&
      Boolean(existingCustomerEmail) &&
      existingCustomerEmail === userEmail);

  if (!canAccess) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (existingRequest.status === "closed") {
    return NextResponse.json(
      { error: "Ticket is closed and cannot receive new messages." },
      { status: 400 },
    );
  }

  let savedMessage;
  try {
    savedMessage = await insertContactMessage({
      requestRowId: existingRequest.id,
      senderType: "user",
      senderUserId: userId,
      message: message || "Datei-Anhang",
      meta: { source: "thread_reply", attachments },
    });
  } catch (error) {
    console.error("[contact] failed to save thread message:", error);
    return NextResponse.json({ error: "Failed to save message." }, { status: 500 });
  }

  // Send email to admin (system notification) + confirmation to user
  const ticketSubject = existingRequest.subject ?? "Kontaktanfrage";

  const formTemplate = existingRequest.form_key
    ? await getContactFormByKey(existingRequest.form_key, false)
    : null;

  Promise.all([getSmtpConfigFromDb(), getEmailTemplateParts(), resolveEmailSettings(formTemplate?.email_settings ?? null)])
    .then(([smtpConfig, parts, emailSettings]) => {
      if (!smtpConfig.enabled) return;

      const prefix = emailSettings.adminSubjectPrefix || "NEUE NACHRICHT";
      const ccAddresses = splitEmails(emailSettings.adminCc);
      const bccAddresses = splitEmails(emailSettings.adminBcc);

      // Admin notification
      if (emailSettings.sendAdminNotification) {
        sendMail({
          to: smtpConfig.email,
          cc: ccAddresses.length > 0 ? ccAddresses.join(", ") : undefined,
          bcc: bccAddresses.length > 0 ? bccAddresses.join(", ") : undefined,
          subject: `${prefix}: Re: ${ticketSubject} [${existingRequest.request_id}]`,
          html: ticketReplyHtml({
            recipientName: null,
            senderLabel: existingRequest.customer_name ?? existingRequest.customer_email ?? "Kunde",
            subject: ticketSubject,
            message,
            requestId: existingRequest.request_id,
            customerEmail: existingRequest.customer_email ?? null,
            siteUrl,
            parts,
          }),
        }).catch((err) => console.error("[SMTP] Admin notification failed:", err));
      }

      // User confirmation
      if (emailSettings.sendCustomerConfirmation && existingRequest.customer_email) {
        sendMail({
          to: existingRequest.customer_email,
          subject: `Re: ${ticketSubject} [${existingRequest.request_id}]`,
          html: contactConfirmationHtml({
            customerName: existingRequest.customer_name ?? null,
            subject: ticketSubject,
            requestId: existingRequest.request_id,
            customerEmail: existingRequest.customer_email ?? null,
            siteUrl,
            parts,
          }),
        }).catch((err) => console.error("[SMTP] User confirmation failed:", err));
      }
    })
    .catch((err) => console.error("[SMTP] Failed to load config/templates:", err));

  revalidateContactRoutes(requestId);

  return NextResponse.json({ ok: true, message: savedMessage });
}
