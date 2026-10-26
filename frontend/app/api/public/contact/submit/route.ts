import { NextResponse } from "next/server";
import { revalidateContactRoutes } from "@/lib/contact/cache";
import {
  getContactFormByKey,
  insertContactMessage,
  insertContactRequest,
} from "@/lib/contact/repository";
import { normalizeContactFormKey, splitEmails } from "@/lib/contact/utils";
import { signTicketClaim } from "@/lib/contact/claim";
import { resolveEmailSettings } from "@/lib/contact/email-settings";
import type { ContactFieldDefinition } from "@/lib/contact/types";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { getSmtpConfigFromDb, sendMail } from "@/lib/email/smtp";
import { contactNotificationHtml, contactConfirmationHtml } from "@/lib/email/templates";
import { getEmailTemplateParts } from "@/lib/email/template-cache";
import { rateLimitGuard } from "@/lib/security/rate-limit";
import { readJsonBody } from "@/lib/security/input";
import { resolveSiteUrlOrNull } from "@/lib/site-url";

const CONTACT_ROUTE = "public/contact/submit";

type SubmitRequestBody = {
  key?: string;
  values?: Record<string, unknown>;
};

function readStringValue(values: Record<string, unknown>, field: ContactFieldDefinition) {
  const value = values[field.key];
  if (typeof value !== "string") {
    return "";
  }

  return value.trim();
}

function isLikelyPublicImageUrl(value: string) {
  if (!value) return false;
  const lower = value.toLowerCase();
  if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
    return false;
  }

  return !/\s/.test(value);
}

function validateValues(
  fields: ContactFieldDefinition[],
  values: Record<string, unknown>,
): { ok: true; normalized: Record<string, string> } | { ok: false; error: string } {
  const normalized: Record<string, string> = {};

  for (const field of fields) {
    const value = readStringValue(values, field);

    if (field.required && !value) {
      return { ok: false, error: `Feld \"${field.label}\" ist erforderlich.` };
    }

    if (field.type === "email" && value && !value.includes("@")) {
      return { ok: false, error: `Feld \"${field.label}\" ist keine gültige E-Mail.` };
    }

    if (field.type === "select" && value && field.options?.length) {
      if (!field.options.includes(value)) {
        return {
          ok: false,
          error: `Feld \"${field.label}\" enthält einen ungültigen Wert.`,
        };
      }
    }

    if (field.type === "image" && value && !isLikelyPublicImageUrl(value)) {
      return {
        ok: false,
        error: `Feld \"${field.label}\" enthält keine gültige Bild-URL.`,
      };
    }

    if (value) {
      normalized[field.key] = value;
    }
  }

  return { ok: true, normalized };
}

export async function POST(request: Request) {
  // Einmal pro Request aufloesen: die E-Mail-Callbacks unten sind `.then`-
  // Handler und damit nicht async.
  const siteUrl = await resolveSiteUrlOrNull();
  const parsed = await readJsonBody<SubmitRequestBody>(request);
  if (!parsed.ok) return parsed.response;
  const payload = parsed.body ?? {};

  const normalizedKey = normalizeContactFormKey(payload.key ?? "general");

  // 3 submissions / 10 minutes per IP, per form, plus the global budget
  // rateLimitGuard always adds — the IP alone is forgeable, the form whose
  // recipients get mailed is not.
  const limited = await rateLimitGuard({
    route: CONTACT_ROUTE,
    maxAttempts: 3,
    windowSeconds: 600,
    blockDurationSeconds: 1800,
    headers: request.headers,
    subject: `form:${normalizedKey}`,
  });
  if (limited) return limited;

  const values =
    payload.values && typeof payload.values === "object" && !Array.isArray(payload.values)
      ? payload.values
      : {};

  const form = await getContactFormByKey(normalizedKey, true);

  if (!form) {
    return NextResponse.json(
      { error: `Contact form \"${normalizedKey}\" not found.` },
      { status: 404 },
    );
  }

  const validation = validateValues(form.fields, values);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  const sessionUser = await getCurrentUser();
  const userId = sessionUser?.id ?? null;
  const userEmail =
    typeof sessionUser?.email === "string" ? sessionUser.email.toLowerCase() : null;

  const normalizedValues = validation.normalized;
  const message = normalizedValues.message ?? "Neue Kontaktanfrage";
  const subject = normalizedValues.subject ?? form.name;

  // Resolve customer email: configured field → auto-detect email-type field → "email" key → auth user
  const emailSettings = await resolveEmailSettings(form.email_settings);
  const configuredEmailField = emailSettings.customerEmailField || "email";

  let customerEmailRaw: string | null = null;

  // 1. Try the configured customerEmailField
  if (normalizedValues[configuredEmailField]?.includes("@")) {
    customerEmailRaw = normalizedValues[configuredEmailField];
  }

  // 2. Fallback: try hardcoded "email" key
  if (!customerEmailRaw && normalizedValues.email?.includes("@")) {
    customerEmailRaw = normalizedValues.email;
  }

  // 3. Fallback: auto-detect any field with type "email" in the form definition
  if (!customerEmailRaw) {
    const emailField = form.fields.find(
      (f) => f.type === "email" && normalizedValues[f.key]?.includes("@"),
    );
    if (emailField) {
      customerEmailRaw = normalizedValues[emailField.key];
    }
  }

  // 4. Fallback: auth user email
  if (!customerEmailRaw && emailSettings.useAuthEmail) {
    customerEmailRaw = userEmail;
  }

  const customerEmail =
    typeof customerEmailRaw === "string" && customerEmailRaw
      ? customerEmailRaw.toLowerCase()
      : null;
  if (customerEmail) {
    normalizedValues.email = customerEmail;
  }
  const customerName = normalizedValues.name ?? null;

  if (!userId && !customerEmail) {
    return NextResponse.json(
      {
        error:
          "Für anonyme Anfragen ist ein E-Mail-Feld erforderlich. Bitte E-Mail ausfüllen oder einloggen.",
      },
      { status: 400 },
    );
  }

  let created: { id: number; request_id: string };
  try {
    created = await insertContactRequest({
      formTemplateId: form.id,
      formKey: form.key,
      userId,
      customerName,
      customerEmail,
      subject,
      payload: normalizedValues,
    });

    await insertContactMessage({
      requestRowId: created.id,
      senderType: userId ? "user" : "system",
      senderUserId: userId,
      message,
      meta: { source: "contact_form", form_key: form.key },
    });
  } catch (error) {
    console.error("[contact] failed to create contact request:", error);
    return NextResponse.json(
      { error: "Failed to create contact request." },
      { status: 500 },
    );
  }

  revalidateContactRoutes(created.request_id);

  // Send emails (non-blocking — don't fail the request if email fails)
  const requestId = created.request_id;

  // emailSettings already resolved above — reuse it
  Promise.all([getSmtpConfigFromDb(), getEmailTemplateParts()])
    .then(([smtpConfig, parts]) => {
      if (!smtpConfig.enabled) return;

      const prefix = emailSettings.adminSubjectPrefix || "NEUE NACHRICHT";
      const ccAddresses = splitEmails(emailSettings.adminCc);
      const bccAddresses = splitEmails(emailSettings.adminBcc);

      // customerEmail already resolved above via smart detection
      const resolvedCustomerEmail = customerEmail;

      // Admin notification
      if (emailSettings.sendAdminNotification) {
        sendMail({
          to: smtpConfig.email,
          cc: ccAddresses.length > 0 ? ccAddresses.join(", ") : undefined,
          bcc: bccAddresses.length > 0 ? bccAddresses.join(", ") : undefined,
          subject: `${prefix}: ${subject}`,
          html: contactNotificationHtml({
            customerName,
            customerEmail: resolvedCustomerEmail,
            subject,
            message,
            formName: form.name,
            requestId,
            payload: normalizedValues,
            fieldLabels: Object.fromEntries(
              form.fields.map((f) => [f.key, f.label]),
            ),
            parts,
          }),
        }).catch((err) => console.error("[SMTP] Admin notification failed:", err));
      }

      // Customer confirmation
      if (emailSettings.sendCustomerConfirmation && resolvedCustomerEmail) {
        sendMail({
          to: resolvedCustomerEmail,
          subject: `Deine Anfrage bei ${smtpConfig.senderName ?? "uns"} — ${subject}`,
          html: contactConfirmationHtml({
            customerName,
            subject,
            requestId,
            customerEmail: resolvedCustomerEmail,
            siteUrl,
            payload: normalizedValues,
            fieldLabels: Object.fromEntries(
              form.fields.map((f) => [f.key, f.label]),
            ),
            parts,
          }),
        }).catch((err) => console.error("[SMTP] Customer confirmation failed:", err));
      }
    })
    .catch((err) => console.error("[SMTP] Failed to load config/templates:", err));

  // A guest has no account yet, so nothing can bind this ticket to them now.
  // Hand them the capability instead — showing it back later is what proves
  // they filed it, and /api/public/contact/claim then writes user_id.
  // Signed-in submitters already carry user_id above and need no token.
  const claimToken = userId ? null : signTicketClaim(requestId);

  return NextResponse.json({
    ok: true,
    requestId,
    claimUrl: claimToken
      ? `/api/public/contact/claim?id=${encodeURIComponent(requestId)}&t=${encodeURIComponent(claimToken)}`
      : null,
    successMessage: form.success_message,
  });
}
