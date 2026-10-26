import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import SettingsPageHeader from "@/components/admin/settings/settings-page-header";
import { Mail } from "lucide-react";
import { SmtpSection, GlobalEmailSettingsSection } from "@/components/admin/settings/email-settings";
import {
  getSmtpConfigFromDb,
  testSmtpConnection,
  saveSmtpConfig,
  type SmtpConfig,
} from "@/lib/email/smtp";
import { getGlobalEmailSettings } from "@/lib/contact/email-settings";
import type { FormEmailSettings } from "@/lib/contact/types";
import { setSetting } from "@/lib/settings/settings-store";
import { unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

export const metadata = { title: "E-Mail | Admin" };

export default function SettingsEmailPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Lade E-Mail Einstellungen..." animation="spinner" />
        </div>
      }
    >
      <SettingsEmailContent />
    </Suspense>
  );
}

async function SettingsEmailContent() {
  noStore();

  const [smtpConfig, globalEmailSettings] = await Promise.all([
    getSmtpConfigFromDb(),
    getGlobalEmailSettings(),
  ]);

  async function handleSaveSmtp(config: SmtpConfig): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return saveSmtpConfig(config);
  }

  async function handleTestConnection(
    config: SmtpConfig,
  ): Promise<{ ok: boolean; error?: string }> {
    "use server";
    await requireAdminAccess();
    return testSmtpConnection(config);
  }

  async function sendTestEmail(to: string): Promise<{ ok: boolean; error?: string }> {
    "use server";
    await requireAdminAccess();
    const { sendMail } = await import("@/lib/email/smtp");
    const { wrapEmail } = await import("@/lib/email/templates");
    const { getEmailTemplateParts } = await import("@/lib/email/template-cache");

    const parts = await getEmailTemplateParts();
    const html = wrapEmail(
      `<h1 style="font-size: 20px; color: #fff; margin: 0; text-align: center;">SMTP Test erfolgreich</h1>
      <p style="margin-top: 12px; font-size: 14px; color: #a3a3a3; text-align: center;">
        Die E-Mail-Konfiguration funktioniert korrekt.
      </p>
      <p style="margin-top: 8px; font-size: 12px; color: #525252; text-align: center;">
        Gesendet am ${new Date().toLocaleString("de-DE")}
      </p>`,
      { parts },
    );

    return sendMail({
      to,
      subject: "Test-E-Mail — SMTP Konfiguration",
      html,
    });
  }

  async function handleSaveGlobalEmailSettings(
    config: FormEmailSettings,
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    return setSetting("email_notifications", config);
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 space-y-6">
      <SettingsPageHeader
        title="E-Mail"
        description="SMTP-Server, Benachrichtigungseinstellungen und E-Mail-Templates."
        icon={<Mail className="h-5 w-5" />}
      />
      <SmtpSection
        initialConfig={smtpConfig}
        saveSmtp={handleSaveSmtp}
        testConnection={handleTestConnection}
        sendTestEmail={sendTestEmail}
      />
      <GlobalEmailSettingsSection
        initialConfig={globalEmailSettings}
        saveConfig={handleSaveGlobalEmailSettings}
      />
      <div className="flex justify-end">
        <Link
          href="/admin/settings/email/templates"
          className="inline-flex items-center gap-2 rounded-md border border-border px-4 py-2 text-sm hover:bg-accent"
        >
          E-Mail Templates bearbeiten
        </Link>
      </div>
    </main>
  );
}
