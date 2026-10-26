import nodemailer from "nodemailer";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { systemSettings } from "@/lib/db/schema/system-settings";
import { SITE_NAME } from "@/lib/brand-config";

export type SmtpConfig = {
  enabled: boolean;
  host: string;
  port: number;
  email: string;
  password: string;
  senderName: string;
};

/** Load SMTP settings from the DB, falling back to .env when unset. */
export async function getSmtpConfigFromDb(): Promise<SmtpConfig> {
  let value: Record<string, unknown> | undefined;

  try {
    const [row] = await db
      .select({ value: systemSettings.value })
      .from(systemSettings)
      .where(eq(systemSettings.key, "smtp"))
      .limit(1);
    value = (row?.value ?? undefined) as Record<string, unknown> | undefined;
  } catch (err) {
    // A DB failure is not the same as "not configured" — say so, then degrade
    // to env instead of pretending the admin UI settings simply weren't there.
    console.error(
      "[SMTP] Could not read settings from the database, falling back to .env:",
      err instanceof Error ? err.message : err,
    );
    return getSmtpConfigFromEnv();
  }

  const host = (value?.host as string) || "";
  const email = (value?.email as string) || "";
  if (!host || !email) return getSmtpConfigFromEnv();

  return {
    enabled: value?.enabled === true,
    host,
    port: typeof value?.port === "number" ? value.port : 465,
    email,
    password: (value?.password as string) || "",
    senderName: (value?.sender_name as string) || SITE_NAME,
  };
}

/** Sync read from .env (for cases where async is not possible) */
export function getSmtpConfigFromEnv(): SmtpConfig {
  return {
    enabled: process.env.ENABLE_SMTP === "true",
    host: process.env.SMTP_HOST ?? "",
    port: parseInt(process.env.SMTP_PORT ?? "465", 10),
    email: process.env.SMTP_EMAIL ?? "",
    password: process.env.SMTP_PASSWORD ?? "",
    senderName: process.env.NEXT_PUBLIC_SITE_NAME ?? SITE_NAME,
  };
}

/** @deprecated Use getSmtpConfigFromDb() for async contexts */
export function getSmtpConfig() {
  return {
    host: process.env.SMTP_HOST ?? "",
    port: parseInt(process.env.SMTP_PORT ?? "465", 10),
    email: process.env.SMTP_EMAIL ?? "",
    password: process.env.SMTP_PASSWORD ?? "",
  };
}

export function isSmtpEnabled(): boolean {
  return process.env.ENABLE_SMTP === "true";
}

/**
 * Whether a mail can actually leave the box.
 *
 * `enabled` alone is the admin's *intent* — jemand kann den Schalter im Admin
 * umlegen, ohne Host/Passwort zu hinterlegen; trusting that flag then means
 * telling users "check your inbox" for a send that dies inside nodemailer.
 * Anything deciding whether to promise delivery must ask this, not `.enabled`.
 */
export function canSendMail(config: SmtpConfig): boolean {
  return Boolean(config.enabled && config.host && config.email && config.password);
}

function createTransportFromConfig(config: SmtpConfig) {
  if (!config.host || !config.email || !config.password) {
    throw new Error("SMTP not configured.");
  }

  return nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: {
      user: config.email,
      pass: config.password,
    },
  });
}

export type SendMailOptions = {
  to: string;
  cc?: string;
  bcc?: string;
  subject: string;
  text?: string;
  html?: string;
};

export async function sendMail(
  options: SendMailOptions,
): Promise<{ ok: boolean; error?: string }> {
  const config = await getSmtpConfigFromDb();

  if (!canSendMail(config)) {
    // Loud on purpose: callers used to drop this silently, so password-reset
    // and verification mails vanished with no log line at all.
    console.warn(
      `[SMTP] not configured — not sending "${options.subject}" to ${options.to}`,
    );
    return { ok: false, error: "SMTP is disabled or incomplete" };
  }

  try {
    const transport = createTransportFromConfig(config);
    await transport.sendMail({
      from: `"${config.senderName}" <${config.email}>`,
      to: options.to,
      cc: options.cc || undefined,
      bcc: options.bcc || undefined,
      subject: options.subject,
      text: options.text,
      html: options.html,
    });
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown SMTP error";
    console.error("[SMTP] Failed to send email:", message);
    return { ok: false, error: message };
  }
}

export async function testSmtpConnection(
  config?: SmtpConfig,
): Promise<{ ok: boolean; error?: string }> {
  const c = config ?? (await getSmtpConfigFromDb());

  if (!canSendMail(c)) {
    return { ok: false, error: "SMTP is disabled or incomplete" };
  }

  try {
    const transport = createTransportFromConfig(c);
    await transport.verify();
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return { ok: false, error: message };
  }
}

export async function saveSmtpConfig(
  config: SmtpConfig,
): Promise<{ error: string | null }> {
  const value = {
    enabled: config.enabled,
    host: config.host,
    port: config.port,
    email: config.email,
    password: config.password,
    sender_name: config.senderName,
  };

  try {
    await db
      .insert(systemSettings)
      .values({ key: "smtp", value })
      .onConflictDoUpdate({
        target: systemSettings.key,
        set: { value, updatedAt: new Date() },
      });
    return { error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown database error";
    console.error("[SMTP] Failed to save settings:", message);
    return { error: message };
  }
}
