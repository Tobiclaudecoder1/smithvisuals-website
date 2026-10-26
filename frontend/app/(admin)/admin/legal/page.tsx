import { requireAdminAccess } from "@/lib/admin/require-admin";
import Loading from "@/components/layout/loading";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { legalPages as legalPagesTable } from "@/lib/db/schema/legal";
import { getAllLegalPages } from "@/lib/legal/repository";
import { revalidateLegalPages } from "@/lib/legal/cache";
import type { LegalPage } from "@/lib/legal/types";
import type { LegalProfile } from "@/lib/legal/generator";
import { getLegalProfile, saveLegalProfile } from "@/lib/legal/profile-store";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";
import LegalPagesClient from "@/components/admin/legal/legal-pages-client";

export const metadata = { title: "Rechtliches | Admin" };

export default function AdminLegalPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Rechtliche Seiten werden geladen …" animation="spinner" />
        </div>
      }
    >
      <AdminLegalContent />
    </Suspense>
  );
}

async function AdminLegalContent() {
  noStore();

  // AUTHZ: this read used to run on the service-role client with no page-level
  // guard of its own — the (admin) layout's requireAdminAccess() is the gate.
  // Made explicit here so the page fails closed on its own.
  await requireAdminAccess();

  const pages = await getAllLegalPages();
  const legalProfile = await getLegalProfile();

  async function persistLegalProfile(
    profile: LegalProfile,
  ): Promise<{ error: string | null }> {
    "use server";
    // Eigener Guard: ein Layout guarded keine Server Action.
    await requireAdminAccess();
    return saveLegalProfile(profile);
  }

  async function saveLegalPage(
    key: string,
    updates: Partial<Omit<LegalPage, "id" | "key" | "label">>,
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();

    try {
      await db
        .update(legalPagesTable)
        .set({
          ...(updates.title_de !== undefined ? { titleDe: updates.title_de } : {}),
          ...(updates.title_en !== undefined ? { titleEn: updates.title_en } : {}),
          ...(updates.content_de !== undefined ? { contentDe: updates.content_de } : {}),
          ...(updates.content_en !== undefined ? { contentEn: updates.content_en } : {}),
          ...(updates.is_active_de !== undefined ? { isActiveDe: updates.is_active_de } : {}),
          ...(updates.is_active_en !== undefined ? { isActiveEn: updates.is_active_en } : {}),
          updatedAt: new Date(),
        })
        .where(eq(legalPagesTable.key, key));
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Unknown database error" };
    }

    revalidateLegalPages(key);
    return { error: null };
  }

  return (
    <LegalPagesClient
      initialPages={pages}
      saveAction={saveLegalPage}
      initialProfile={legalProfile}
      saveProfileAction={persistLegalProfile}
    />
  );
}
