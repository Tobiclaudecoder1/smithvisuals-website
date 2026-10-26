import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import SettingsPageHeader from "@/components/admin/settings/settings-page-header";
import { FileCode } from "lucide-react";
import { TemplateSection } from "@/components/admin/settings/email-templates-settings";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { emailTemplates } from "@/lib/db/schema/email";
import { revalidateEmailTemplates, getAllEmailTemplates } from "@/lib/email/template-cache";
import type { EmailTemplateRow } from "@/lib/email/template-cache";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "E-Mail-Templates | Admin" };

export default function SettingsEmailTemplatesPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Lade Templates..." animation="spinner" />
        </div>
      }
    >
      <SettingsEmailTemplatesContent />
    </Suspense>
  );
}

async function SettingsEmailTemplatesContent() {
  noStore();

  const templates: EmailTemplateRow[] = await getAllEmailTemplates();

  async function saveTemplate(
    id: number,
    html: string,
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();
    try {
      await db
        .update(emailTemplates)
        .set({ html, updatedAt: new Date() })
        .where(eq(emailTemplates.id, id));
    } catch (err) {
      console.error("[settings/email/templates] save failed:", err);
      return { error: err instanceof Error ? err.message : "Unknown database error" };
    }
    revalidateEmailTemplates();
    return { error: null };
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-10 space-y-6">
      <SettingsPageHeader
        title="E-Mail Templates"
        description="Alle E-Mail-Templates des Systems. Jedes Template kann individuell angepasst werden."
        icon={<FileCode className="h-5 w-5" />}
      />
      <TemplateSection templates={templates} saveTemplate={saveTemplate} />
    </main>
  );
}
