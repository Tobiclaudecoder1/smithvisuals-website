/**
 * Event email notifications.
 *
 * Admin notification target: uses the SMTP `email` (from address) from system_settings.
 * To configure a separate admin notification address, add a `admin_notification_email`
 * key to the system_settings table. Currently this module always falls back to the SMTP
 * from address if no dedicated setting exists.
 */

import { sendMail, getSmtpConfigFromDb } from "@/lib/email/smtp";
import { wrapEmail, escapeHtml } from "@/lib/email/templates";
import { getEmailTemplateParts } from "@/lib/email/template-cache";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("de-DE", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function renderTemplate(template: string, vars: Record<string, string>): string {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(new RegExp(key.replace(/[{}]/g, '\\$&'), 'g'), value);
  }
  return result;
}

function buildLocationBlock(location: string | null): string {
  if (!location) return "";
  return `<p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Ort</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0 0 12px 0;">${escapeHtml(location)}</p>`;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Send a registration confirmation email to the registrant.
 */
export async function sendRegistrationConfirmationEmail(opts: {
  to: string;
  name: string;
  eventName: string;
  eventDate: string;
  eventLocation: string | null;
  role: string;
}): Promise<void> {
  const roleLabel = opts.role === "participant" ? "Teilnehmer" : "Zuschauer";
  const dateFormatted = formatDate(opts.eventDate);
  const locationBlock = buildLocationBlock(opts.eventLocation);

  let parts: Record<string, string> = {};
  try {
    parts = await getEmailTemplateParts();
  } catch {
    // DB not available — use hardcoded fallback
  }

  let body: string;

  if (parts.event_registration_confirmed) {
    body = renderTemplate(parts.event_registration_confirmed, {
      "{{NAME}}": escapeHtml(opts.name),
      "{{EVENT_NAME}}": escapeHtml(opts.eventName),
      "{{EVENT_DATE}}": dateFormatted,
      "{{LOCATION_BLOCK}}": locationBlock,
      "{{ROLE}}": roleLabel,
    });
  } else {
    body = `<p style="font-size: 22px; font-weight: bold; color: #ffffff; margin: 0 0 16px 0;">Anmeldung bestätigt</p>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">Hallo ${escapeHtml(opts.name)},</p>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">deine Anmeldung für die folgende Veranstaltung wurde bestätigt:</p>
<div style="background-color: #1a1a1a; border: 1px solid #2a2a2a; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Veranstaltung</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0 0 12px 0;">${escapeHtml(opts.eventName)}</p>
  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Datum</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0 0 12px 0;">${dateFormatted}</p>
  ${locationBlock}
  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Rolle</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0;">${roleLabel}</p>
</div>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">Wir freuen uns auf deine Teilnahme!</p>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">Bei Fragen kannst du uns jederzeit kontaktieren.</p>`;
  }

  const html = wrapEmail(body, { subtitle: "Anmeldung bestätigt", parts });

  await sendMail({
    to: opts.to,
    subject: `Anmeldung bestätigt: ${opts.eventName}`,
    html,
  });
}

/**
 * Send a cancellation email to the registrant.
 */
export async function sendRegistrationCancelledEmail(opts: {
  to: string;
  name: string;
  eventName: string;
}): Promise<void> {
  let parts: Record<string, string> = {};
  try {
    parts = await getEmailTemplateParts();
  } catch {
    // DB not available — use hardcoded fallback
  }

  let body: string;

  if (parts.event_registration_cancelled) {
    body = renderTemplate(parts.event_registration_cancelled, {
      "{{NAME}}": escapeHtml(opts.name),
      "{{EVENT_NAME}}": escapeHtml(opts.eventName),
    });
  } else {
    body = `<p style="font-size: 22px; font-weight: bold; color: #ffffff; margin: 0 0 16px 0;">Anmeldung storniert</p>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">Hallo ${escapeHtml(opts.name)},</p>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">deine Anmeldung für <strong style="color:#ffffff">${escapeHtml(opts.eventName)}</strong> wurde storniert.</p>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">Falls du Fragen hast oder du glaubst, dass dies ein Fehler ist, melde dich bitte bei uns.</p>`;
  }

  const html = wrapEmail(body, { subtitle: "Anmeldung storniert", parts });

  await sendMail({
    to: opts.to,
    subject: `Anmeldung storniert: ${opts.eventName}`,
    html,
  });
}

/**
 * Send a new-registration notification to the admin.
 *
 * Uses the SMTP `email` (from address) as the admin notification target.
 * Override by storing a separate `admin_notification_email` key in system_settings.
 */
export async function sendNewRegistrationNotifyAdmin(opts: {
  adminEmail: string;
  registrantName: string;
  registrantEmail: string;
  eventName: string;
  eventDate: string;
  role: string;
  registrationId: string;
}): Promise<void> {
  const roleLabel = opts.role === "participant" ? "Teilnehmer" : "Zuschauer";
  const dateFormatted = formatDate(opts.eventDate);

  let parts: Record<string, string> = {};
  try {
    parts = await getEmailTemplateParts();
  } catch {
    // DB not available — use hardcoded fallback
  }

  let body: string;

  if (parts.event_admin_notification) {
    body = renderTemplate(parts.event_admin_notification, {
      "{{EVENT_NAME}}": escapeHtml(opts.eventName),
      "{{EVENT_DATE}}": dateFormatted,
      "{{REGISTRANT_NAME}}": escapeHtml(opts.registrantName),
      "{{REGISTRANT_EMAIL}}": escapeHtml(opts.registrantEmail),
      "{{ROLE}}": roleLabel,
      "{{REGISTRATION_ID}}": escapeHtml(opts.registrationId),
    });
  } else {
    body = `<p style="font-size: 22px; font-weight: bold; color: #ffffff; margin: 0 0 16px 0;">Neue Anmeldung eingegangen</p>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">Es gibt eine neue Anmeldung für eine deiner Veranstaltungen:</p>
<div style="background-color: #1a1a1a; border: 1px solid #2a2a2a; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Veranstaltung</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0 0 12px 0;">${escapeHtml(opts.eventName)}</p>
  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Datum</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0 0 12px 0;">${dateFormatted}</p>
  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Name</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0 0 12px 0;">${escapeHtml(opts.registrantName)}</p>
  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">E-Mail</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0 0 12px 0;">${escapeHtml(opts.registrantEmail)}</p>
  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Rolle</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0 0 12px 0;">${roleLabel}</p>
  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Anmelde-ID</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0; font-family: monospace; font-size: 13px;">${escapeHtml(opts.registrationId)}</p>
</div>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">Melde dich im Admin-Bereich an, um die Anmeldung zu verwalten.</p>`;
  }

  const html = wrapEmail(body, { subtitle: "Neue Anmeldung", parts });

  await sendMail({
    to: opts.adminEmail,
    subject: `Neue Anmeldung: ${opts.eventName} — ${opts.registrantName}`,
    html,
  });
}

/**
 * Resolve the admin notification email address.
 * Falls back to SMTP from address if no dedicated setting is configured.
 */
export async function getAdminNotificationEmail(): Promise<string | null> {
  try {
    // First: check for a dedicated admin_notification_email setting
    const { getSetting } = await import("@/lib/settings/settings-store");
    const value = await getSetting("admin_notification_email");
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  } catch {
    // Not found — fall through to SMTP from address
  }

  // Fallback: use SMTP from address
  try {
    const config = await getSmtpConfigFromDb();
    if (config.email) return config.email;
  } catch {
    // SMTP not configured
  }

  return null;
}

/**
 * Send a waitlist-promotion email to a registrant whose spot just opened up.
 */
export async function sendWaitlistPromotedEmail(opts: {
  to: string;
  name: string;
  eventName: string;
  eventDate: string;
  eventLocation: string | null;
}): Promise<void> {
  const dateFormatted = formatDate(opts.eventDate);
  const locationBlock = buildLocationBlock(opts.eventLocation);

  let parts: Record<string, string> = {};
  try {
    parts = await getEmailTemplateParts();
  } catch {
    // DB not available — use hardcoded fallback
  }

  let body: string;

  if (parts.event_waitlist_promoted) {
    body = renderTemplate(parts.event_waitlist_promoted, {
      "{{NAME}}": escapeHtml(opts.name),
      "{{EVENT_NAME}}": escapeHtml(opts.eventName),
      "{{EVENT_DATE}}": dateFormatted,
      "{{LOCATION_BLOCK}}": locationBlock,
    });
  } else {
    body = `<p style="font-size: 22px; font-weight: bold; color: #ffffff; margin: 0 0 16px 0;">Glückwunsch — du bist dabei!</p>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">Hallo ${escapeHtml(opts.name)},</p>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">ein Platz ist freigeworden und du wurdest von der Warteliste auf die Teilnehmerliste gerückt!</p>
<div style="background-color: #1a1a1a; border: 1px solid #2a2a2a; border-radius: 8px; padding: 16px 20px; margin: 20px 0;">
  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Veranstaltung</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0 0 12px 0;">${escapeHtml(opts.eventName)}</p>
  <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #737373; margin: 0 0 4px 0;">Datum</p>
  <p style="font-size: 15px; color: #e5e5e5; margin: 0;">${dateFormatted}</p>
  ${locationBlock}
</div>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">Wir freuen uns auf deine Teilnahme!</p>
<p style="font-size: 15px; line-height: 1.6; color: #d4d4d4; margin: 0 0 12px 0;">Bei Fragen kannst du uns jederzeit kontaktieren.</p>`;
  }

  const html = wrapEmail(body, { subtitle: "Du bist dabei!", parts });

  await sendMail({
    to: opts.to,
    subject: `Du bist dabei: ${opts.eventName}`,
    html,
  });
}
