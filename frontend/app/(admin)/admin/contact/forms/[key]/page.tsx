import ContactTemplateEditor from "@/components/admin/contact/contact-template-editor";
import Loading from "@/components/layout/loading";
import { normalizeContactFormKey } from "@/lib/contact/utils";
import { getContactFormByKey } from "@/lib/contact/repository";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export const metadata = { title: "Formular-Vorlage bearbeiten | Admin" };

type AdminContactFormEditPageProps = {
  params: Promise<{ key: string }>;
};

export default function AdminContactFormEditPage(props: AdminContactFormEditPageProps) {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Contact &rsaquo; Forms</p>
        <h1 className="mt-1 text-2xl font-semibold">Formular-Vorlage bearbeiten</h1>
      </div>
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loading label="Formular-Vorlage wird geladen …" animation="spinner" />
          </div>
        }
      >
        <AdminContactFormEditPageContent {...props} />
      </Suspense>
    </main>
  );
}

async function AdminContactFormEditPageContent({
  params,
}: AdminContactFormEditPageProps) {
  noStore();

  const { key } = await params;
  const form = await getContactFormByKey(normalizeContactFormKey(key), false);
  if (!form) {
    notFound();
  }

  return (
    <ContactTemplateEditor
      initialKey={form.key}
      initialName={form.name}
      initialDescription={form.description ?? ""}
      initialSubmitLabel={form.submit_label}
      initialSuccessMessage={form.success_message}
      initialFieldsJson={JSON.stringify(form.fields, null, 2)}
      initialSortOrder={form.sort_order}
      initialIsActive={form.is_active}
      initialEmailSettings={form.email_settings}
    />
  );
}
