import { NextResponse } from "next/server";
import { requireAdminApiAuth } from "@/lib/admin/require-admin";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { db } from "@/lib/db/client";
import { adminMessageRefs } from "@/lib/db/schema/misc";
import { getSmtpConfigFromDb, sendMail } from "@/lib/email/smtp";
import { wrapEmail, escapeHtml } from "@/lib/email/templates";
import { getEmailTemplateParts } from "@/lib/email/template-cache";


type LinkEntry = { type: string; url: string };

type SendMessageBody = {
  email?: string;
  subject?: string;
  message?: string;
  links?: LinkEntry[];
};

export async function POST(request: Request) {
  if (!(await requireAdminApiAuth())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const adminUserId = (await getCurrentUser())?.id ?? null;

  let payload: SendMessageBody;
  try {
    payload = (await request.json()) as SendMessageBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  const subject =
    typeof payload.subject === "string" ? payload.subject.trim() : "";
  const message =
    typeof payload.message === "string" ? payload.message.trim() : "";
  const links = Array.isArray(payload.links) ? payload.links : [];

  if (!email || !subject || !message) {
    return NextResponse.json(
      { error: "email, subject und message sind erforderlich." },
      { status: 400 },
    );
  }

  const parts = await getEmailTemplateParts();
  const smtpConfig = await getSmtpConfigFromDb();

  // SMTP-Check vor jedem Schreibzugriff — sonst legt ein deaktivierter Mailer
  // Tracking-Refs an, die nie versendet wurden.
  if (!smtpConfig.enabled) {
    return NextResponse.json(
      { error: "SMTP ist deaktiviert. Nachricht konnte nicht gesendet werden." },
      { status: 500 },
    );
  }

  // Convert markdown-style links to HTML links in the message
  const htmlMessage = escapeHtml(message).replace(
    /\[([^\]]+)\]\(([^)]+)\)/g,
    '<a href="$2" style="color: #ef4444; text-decoration: underline;">$1</a>',
  );

  // Ref-Zeilen und Versand in EINER Transaktion: die Ref-Codes stehen in der
  // Mail, müssen also vor sendMail() existieren — schlägt der Versand fehl,
  // rollt der throw sie wieder zurück, statt Karteileichen zu hinterlassen.
  // SMTP-Roundtrip hält währenddessen eine DB-Connection. Bei
  // Massenversand stattdessen Outbox-Tabelle + Worker.
  const mailError: string[] = [];
  try {
    await db.transaction(async (tx) => {
      // Create one tracking ref per link. AUTHZ: was `createAdminClient()`
      // (service role, RLS bypassed); the gate is the requireAdminApiAuth().
      //
      // The supabase version wrote `id`/`link_type`/`link_url`/`sent_by`, none
      // of which are columns of admin_message_refs — every insert errored and
      // was silently dropped, so no ref ever existed. Ported onto the real
      // columns.
      const refCodeByUrl = new Map<string, string>();
      for (const link of links) {
        if (typeof link?.url !== "string" || !link.url) continue;
        const [row] = await tx
          .insert(adminMessageRefs)
          .values({
            targetType: link.type ?? "page",
            targetUrl: link.url,
            recipientEmail: email,
            meta: adminUserId ? { sentBy: adminUserId } : {},
          })
          .returning({ refCode: adminMessageRefs.refCode });
        // Keyed by the escaped URL: the message body is HTML-escaped before the
        // markdown links are turned into <a href="...">, so that is the form the
        // href attribute actually carries.
        if (row) refCodeByUrl.set(escapeHtml(link.url), row.refCode);
      }

      // Append each link's own ref code. The supabase version looped over all
      // refs and rewrote every href on each pass, so every link ended up
      // carrying every ref code; one lookup per href is both shorter and correct.
      const processedMessage = htmlMessage.replace(
        /href="([^"]+)"/g,
        (match, url: string) => {
          const refCode = refCodeByUrl.get(url);
          if (!refCode) return match;
          return `href="${url}${url.includes("?") ? "&amp;" : "?"}ref=${refCode}"`;
        },
      );

      const body = `
    <h2 style="margin: 0 0 16px; font-size: 18px; color: #fff;">Hallo,</h2>
    <div style="font-size: 14px; line-height: 1.7; color: #d4d4d4; white-space: pre-wrap;">${processedMessage}</div>
  `;

      const mailResult = await sendMail({
        to: email,
        subject,
        html: wrapEmail(body, { subtitle: subject, parts }),
      });

      if (!mailResult.ok) {
        mailError.push(mailResult.error ?? "E-Mail konnte nicht gesendet werden.");
        throw new Error("sendMail failed — rolling back admin_message_refs");
      }
    });
  } catch (err) {
    console.error("[Messages] Send failed, message refs rolled back:", err);
    return NextResponse.json(
      { error: mailError[0] ?? "E-Mail konnte nicht gesendet werden." },
      { status: 500 },
    );
  }

  // The old "log to admin_sent_messages" block is gone — that table
  // has never existed in this schema (nor in the legacy `ref` dump), so the
  // insert always threw straight into an empty catch. admin_message_refs above
  // is the surviving audit trail. Add a real sent-log table when someone asks
  // for a sent-messages view.
  return NextResponse.json({ ok: true });
}
