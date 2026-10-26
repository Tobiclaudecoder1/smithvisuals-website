import { SITE_NAME } from "@/lib/brand-config";

const BRAND = SITE_NAME;

const DEFAULT_HEADER = `<div style="padding: 24px 32px; border-bottom: 1px solid #262626;">
  <h1 style="margin: 0; font-size: 20px; color: #fff;">{{BRAND}}</h1>
  {{SUBTITLE}}
</div>`;

const DEFAULT_FOOTER = `<div style="padding: 20px 32px; border-top: 1px solid #262626; text-align: center;">
  <p style="margin: 0; font-size: 12px; color: #525252;">&copy; {{YEAR}} {{BRAND}} &mdash; Alle Rechte vorbehalten.</p>
  <p style="margin: 4px 0 0; font-size: 11px; color: #404040;">Bitte antworte nicht direkt auf diese E-Mail.</p>
</div>`;

/** Replace all {{PLACEHOLDER}} variables in a template string */
function renderTemplate(template: string, vars: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(new RegExp(key.replace(/[{}]/g, '\\$&'), 'g'), value);
  }
  return result;
}

/** Replace {{BRAND}}, {{YEAR}}, {{SUBTITLE}} placeholders */
function renderPart(
  html: string,
  vars: Record<string, string> = {},
): string {
  return html
    .replace(/\{\{BRAND\}\}/g, BRAND)
    .replace(/\{\{YEAR\}\}/g, new Date().getFullYear().toString())
    .replace(/\{\{SUBTITLE\}\}/g, vars.subtitle ?? "");
}

/** Wraps email body content with the full HTML envelope, header, and footer */
export function wrapEmail(
  body: string,
  opts: {
    subtitle?: string;
    parts?: Record<string, string>;
  } = {},
): string {
  const headerHtml = opts.parts?.header ?? DEFAULT_HEADER;
  const footerHtml = opts.parts?.footer ?? DEFAULT_FOOTER;

  const subtitleTag = opts.subtitle
    ? `<p style="margin: 4px 0 0; font-size: 12px; color: #737373; text-transform: uppercase; letter-spacing: 0.1em;">${escapeHtml(opts.subtitle)}</p>`
    : "";

  const vars = { subtitle: subtitleTag };

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0a0a0a; color: #e5e5e5; padding: 40px 20px;">
  <div style="max-width: 600px; margin: 0 auto; background: #141414; border: 1px solid #262626; border-radius: 16px; overflow: hidden;">
    ${renderPart(headerHtml, vars)}
    <div style="padding: 32px;">
      ${body}
    </div>
    ${renderPart(footerHtml, vars)}
  </div>
</body>
</html>`;
}

export function contactNotificationHtml({
  customerName,
  customerEmail,
  subject,
  message,
  formName,
  requestId,
  payload,
  fieldLabels,
  parts,
}: {
  customerName: string | null;
  customerEmail: string | null;
  subject: string;
  message: string;
  formName: string;
  requestId: string;
  payload?: Record<string, string>;
  fieldLabels?: Record<string, string>;
  parts?: Record<string, string>;
}): string {
  // Build extra payload rows (skip fields already shown explicitly)
  const skipKeys = new Set(["name", "email", "subject", "message"]);
  const extraRows = payload
    ? Object.entries(payload)
        .filter(([key, val]) => !skipKeys.has(key) && val)
        .map(([key, val]) => {
          const label = fieldLabels?.[key] ?? key;
          return `<tr>
            <td style="padding: 8px 0; color: #737373; vertical-align: top;">${escapeHtml(label)}</td>
            <td style="padding: 8px 0; white-space: pre-wrap;">${escapeHtml(val)}</td>
          </tr>`;
        })
        .join("")
    : "";

  const customerRows = [
    customerName ? `<tr><td style="padding: 8px 0; color: #737373;">Name</td><td style="padding: 8px 0;">${escapeHtml(customerName)}</td></tr>` : "",
    customerEmail ? `<tr><td style="padding: 8px 0; color: #737373;">E-Mail</td><td style="padding: 8px 0;"><a href="mailto:${escapeHtml(customerEmail)}" style="color: #ef4444;">${escapeHtml(customerEmail)}</a></td></tr>` : "",
  ].filter(Boolean).join("");

  let body: string;

  if (parts?.contact_notification) {
    body = renderTemplate(parts.contact_notification, {
      "{{FORM_NAME}}": escapeHtml(formName),
      "{{REQUEST_ID}}": escapeHtml(requestId),
      "{{CUSTOMER_ROWS}}": customerRows,
      "{{SUBJECT}}": escapeHtml(subject),
      "{{EXTRA_ROWS}}": extraRows,
      "{{MESSAGE}}": escapeHtml(message),
    });
  } else {
    body = `
      <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
        <tr>
          <td style="padding: 8px 0; color: #737373; width: 120px;">Formular</td>
          <td style="padding: 8px 0;">${escapeHtml(formName)}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #737373;">Ticket-ID</td>
          <td style="padding: 8px 0; font-family: monospace; font-size: 12px;">${escapeHtml(requestId)}</td>
        </tr>
        ${customerRows}
        <tr>
          <td style="padding: 8px 0; color: #737373;">Betreff</td>
          <td style="padding: 8px 0;">${escapeHtml(subject)}</td>
        </tr>
        ${extraRows}
      </table>
      <div style="margin-top: 20px; padding: 16px; background: #1a1a1a; border: 1px solid #262626; border-radius: 8px;">
        <p style="margin: 0; font-size: 13px; color: #a3a3a3;">Nachricht:</p>
        <p style="margin: 8px 0 0; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(message)}</p>
      </div>`;
  }

  return wrapEmail(body, { subtitle: "Neue Kontaktanfrage", parts });
}

export function contactConfirmationHtml({
  customerName,
  subject,
  requestId,
  customerEmail,
  siteUrl,
  payload,
  fieldLabels,
  parts,
}: {
  customerName: string | null;
  subject: string;
  requestId: string;
  customerEmail?: string | null;
  siteUrl?: string | null;
  payload?: Record<string, string>;
  fieldLabels?: Record<string, string>;
  parts?: Record<string, string>;
}): string {
  const greeting = customerName ? `Hallo ${escapeHtml(customerName)}` : "Hallo";

  const ticketUrl =
    siteUrl && customerEmail
      ? `${siteUrl.replace(/\/$/, "")}/contact?id=${encodeURIComponent(requestId)}&email=${encodeURIComponent(customerEmail)}`
      : null;

  // Build payload summary rows for customer
  const payloadRows = payload
    ? Object.entries(payload)
        .filter(([, val]) => val)
        .map(([key, val]) => {
          const label = fieldLabels?.[key] ?? key;
          return `<tr>
            <td style="padding: 6px 0; color: #737373; vertical-align: top;">${escapeHtml(label)}</td>
            <td style="padding: 6px 0; white-space: pre-wrap;">${escapeHtml(val)}</td>
          </tr>`;
        })
        .join("")
    : "";

  const ticketButton = ticketUrl
    ? `<div style="margin-top: 20px; text-align: center;">
        <a href="${ticketUrl}" style="display: inline-block; padding: 12px 24px; background: #fff; color: #000; font-size: 14px; font-weight: 600; text-decoration: none; border-radius: 8px;">
          Ticket öffnen &rarr;
        </a>
        <p style="margin-top: 10px; font-size: 11px; color: #525252;">Dieser Link ist nur für dich gültig und an deine E-Mail-Adresse gebunden.</p>
      </div>`
    : "";

  const payloadRowsOrFallback = payloadRows || `<tr>
            <td style="padding: 6px 0; color: #737373; width: 100px;">Betreff</td>
            <td style="padding: 6px 0;">${escapeHtml(subject)}</td>
          </tr>`;

  let body: string;

  if (parts?.contact_confirmation) {
    body = renderTemplate(parts.contact_confirmation, {
      "{{GREETING}}": greeting,
      "{{PAYLOAD_ROWS}}": payloadRowsOrFallback,
      "{{REQUEST_ID}}": escapeHtml(requestId),
      "{{TICKET_BUTTON}}": ticketButton,
    });
  } else {
    body = `
      <h2 style="margin: 0 0 16px; font-size: 18px; color: #fff;">${greeting},</h2>
      <p style="font-size: 14px; line-height: 1.6; color: #d4d4d4;">
        vielen Dank für deine Nachricht! Wir haben deine Anfrage erhalten und melden uns schnellstmöglich bei dir.
      </p>
      <div style="margin-top: 20px; padding: 16px; background: #1a1a1a; border: 1px solid #262626; border-radius: 8px;">
        <p style="margin: 0 0 12px; font-size: 13px; color: #a3a3a3;">Deine Angaben:</p>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          ${payloadRowsOrFallback}
          <tr>
            <td style="padding: 6px 0; color: #737373;">Ticket-ID</td>
            <td style="padding: 6px 0; font-family: monospace; font-size: 11px;">${escapeHtml(requestId)}</td>
          </tr>
        </table>
      </div>
      ${ticketButton}`;
  }

  return wrapEmail(body, { parts });
}

export function ticketReplyHtml({
  recipientName,
  senderLabel,
  subject,
  message,
  requestId,
  customerEmail,
  siteUrl,
  parts,
}: {
  recipientName: string | null;
  senderLabel: string;
  subject: string;
  message: string;
  requestId: string;
  customerEmail?: string | null;
  siteUrl?: string | null;
  parts?: Record<string, string>;
}): string {
  const greeting = recipientName ? `Hallo ${escapeHtml(recipientName)}` : "Hallo";

  const ticketUrl =
    siteUrl && customerEmail
      ? `${siteUrl.replace(/\/$/, "")}/contact?id=${encodeURIComponent(requestId)}&email=${encodeURIComponent(customerEmail)}`
      : null;

  const ticketButton = ticketUrl
    ? `<div style="margin-top: 20px; text-align: center;">
        <a href="${ticketUrl}" style="display: inline-block; padding: 12px 24px; background: #fff; color: #000; font-size: 14px; font-weight: 600; text-decoration: none; border-radius: 8px;">
          Ticket öffnen &rarr;
        </a>
      </div>`
    : "";

  let body: string;

  if (parts?.ticket_reply) {
    body = renderTemplate(parts.ticket_reply, {
      "{{GREETING}}": greeting,
      "{{SENDER}}": escapeHtml(senderLabel),
      "{{SUBJECT}}": escapeHtml(subject),
      "{{REQUEST_ID}}": escapeHtml(requestId),
      "{{MESSAGE}}": escapeHtml(message),
      "{{TICKET_BUTTON}}": ticketButton,
    });
  } else {
    body = `
      <h2 style="margin: 0 0 16px; font-size: 18px; color: #fff;">${greeting},</h2>
      <p style="font-size: 14px; color: #d4d4d4; margin-bottom: 16px;">
        Es gibt eine neue Antwort von <strong>${escapeHtml(senderLabel)}</strong> zu deinem Ticket.
      </p>
      <div style="margin-bottom: 16px; padding: 16px; background: #1a1a1a; border: 1px solid #262626; border-radius: 8px;">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 6px 0; color: #737373; width: 100px;">Betreff</td>
            <td style="padding: 6px 0;">${escapeHtml(subject)}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; color: #737373;">Ticket-ID</td>
            <td style="padding: 6px 0; font-family: monospace; font-size: 11px;">${escapeHtml(requestId)}</td>
          </tr>
        </table>
      </div>
      <div style="padding: 16px; background: #1a1a1a; border: 1px solid #262626; border-radius: 8px;">
        <p style="margin: 0; font-size: 13px; color: #a3a3a3;">Nachricht:</p>
        <p style="margin: 8px 0 0; font-size: 14px; line-height: 1.6; white-space: pre-wrap;">${escapeHtml(message)}</p>
      </div>
      ${ticketButton}`;
  }

  return wrapEmail(body, { subtitle: "Neue Antwort auf dein Ticket", parts });
}

/**
 * HTML-escape a value for interpolation into email markup (text *and* attribute
 * contexts, hence the quote escaping).
 *
 * Takes `unknown` on purpose: callers hand it DB row fields and form payload
 * values that are typed `string` but arrive as numbers/booleans at runtime
 * (serial ids, numeric form answers). A `.replace is not a function` here kills
 * the whole mail, so coerce instead of trusting the caller's type.
 */
export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// --- better-auth transactional mails -----------------------------------------

function authActionHtml(opts: {
  subtitle: string;
  heading: string;
  intro: string;
  cta: string;
  url: string;
  hint: string;
}): string {
  const url = escapeHtml(opts.url);
  return wrapEmail(
    `<h2 style="margin: 0 0 12px; font-size: 18px; color: #fff;">${escapeHtml(opts.heading)}</h2>
      <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #a3a3a3;">${escapeHtml(opts.intro)}</p>
      <p style="margin: 0 0 24px;">
        <a href="${url}" style="display: inline-block; padding: 12px 24px; background: #2563eb; color: #fff; border-radius: 8px; font-size: 14px; text-decoration: none;">${escapeHtml(opts.cta)}</a>
      </p>
      <p style="margin: 0 0 8px; font-size: 12px; color: #737373;">Falls der Button nicht funktioniert, kopiere diesen Link in deinen Browser:</p>
      <p style="margin: 0 0 24px; font-size: 12px; word-break: break-all; color: #737373;">${url}</p>
      <p style="margin: 0; font-size: 12px; color: #525252;">${escapeHtml(opts.hint)}</p>`,
    { subtitle: opts.subtitle },
  );
}

export function verifyEmailHtml({ url }: { url: string }): string {
  return authActionHtml({
    subtitle: "E-Mail bestätigen",
    heading: "Bestätige deine E-Mail-Adresse",
    intro: "Klicke auf den Button, um deine E-Mail-Adresse zu bestätigen und dein Konto zu aktivieren.",
    cta: "E-Mail bestätigen",
    url,
    hint: "Wenn du dich nicht registriert hast, kannst du diese E-Mail ignorieren.",
  });
}

export function resetPasswordHtml({ url }: { url: string }): string {
  return authActionHtml({
    subtitle: "Passwort zurücksetzen",
    heading: "Neues Passwort festlegen",
    intro: "Klicke auf den Button, um ein neues Passwort zu vergeben. Der Link ist eine Stunde gültig.",
    cta: "Passwort zurücksetzen",
    url,
    hint: "Wenn du kein neues Passwort angefordert hast, kannst du diese E-Mail ignorieren.",
  });
}
