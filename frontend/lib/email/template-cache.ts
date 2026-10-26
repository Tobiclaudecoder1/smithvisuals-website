import { unstable_cache, revalidateTag } from "next/cache";
import { asc } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { emailTemplates } from "@/lib/db/schema/email";

// AUTHZ: email_templates RLS was admin-only ALL (read+write). Reads happen from
// server-side mail rendering and the admin editor; the only write path is the
// requireAdminAccess()-gated action in
// app/(admin)/admin/settings/email/templates/page.tsx.

const EMAIL_TEMPLATE_TAG = "email-templates";

export type EmailTemplatePart = {
  id: number;
  key: string;
  label: string;
  html: string;
  updated_at: string;
};

export type EmailTemplateRow = {
  id: number;
  key: string;
  label: string;
  html: string;
  category: string;
  description: string | null;
  placeholders: string[] | null;
  sort_order: number;
  updated_at: string;
};

export const getEmailTemplateParts = unstable_cache(
  async (): Promise<Record<string, string>> => {
    try {
      const rows = await db
        .select({ key: emailTemplates.key, html: emailTemplates.html })
        .from(emailTemplates)
        .orderBy(asc(emailTemplates.key));

      const parts: Record<string, string> = {};
      for (const row of rows) {
        parts[row.key] = row.html;
      }
      return parts;
    } catch (error) {
      // Mail senders wrap this in `try { … } catch { /* hardcoded fallback */ }`.
      // Log here so a DB outage is visible instead of silently downgrading
      // every outgoing mail to the built-in template.
      console.error("[email] loading email templates failed", error);
      throw error;
    }
  },
  ["email-template-parts"],
  { tags: [EMAIL_TEMPLATE_TAG], revalidate: 600 },
);

export async function getAllEmailTemplates(): Promise<EmailTemplateRow[]> {
  const rows = await db
    .select()
    .from(emailTemplates)
    .orderBy(asc(emailTemplates.sortOrder));
  return rows.map((row) => ({
    id: row.id,
    key: row.key,
    label: row.label,
    html: row.html,
    category: row.category,
    description: row.description,
    placeholders: row.placeholders,
    sort_order: row.sortOrder,
    updated_at: row.updatedAt.toISOString(),
  }));
}

export function revalidateEmailTemplates() {
  revalidateTag(EMAIL_TEMPLATE_TAG, "max");
}
