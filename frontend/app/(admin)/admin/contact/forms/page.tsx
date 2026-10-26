import Loading from "@/components/layout/loading";
import FormImportButton from "@/components/admin/contact/form-import-button";
import FormExportButton from "@/components/admin/contact/form-export-button";
import { FormToggleButton, FormDeleteButton } from "@/components/admin/contact/form-actions";
import { listContactForms } from "@/lib/contact/repository";
import Link from "next/link";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "Formular-Vorlagen | Admin" };

export default function AdminContactFormsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loading label="Formular-Vorlagen werden geladen …" animation="spinner" />
          </div>
        }
      >
        <AdminContactFormsPageContent />
      </Suspense>
    </main>
  );
}

async function AdminContactFormsPageContent() {
  noStore();

  const forms = await listContactForms();

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Kontakt</p>
          <h1 className="mt-1 text-2xl font-semibold">Formular-Vorlagen</h1>
          <p className="text-sm text-muted-foreground">
            Definiert die verfügbaren Formulare für <code>/contact?key=...</code>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <FormImportButton />
          <Link
            href="/admin/contact/forms/new"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            + Neue Vorlage
          </Link>
        </div>
      </div>

      <section className="rounded-md border border-border bg-card p-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="px-3 py-2 font-medium">Key</th>
                <th className="px-3 py-2 font-medium">Name</th>
                <th className="px-3 py-2 font-medium">Beschreibung</th>
                <th className="px-3 py-2 font-medium">Aktiv</th>
                <th className="px-3 py-2 font-medium">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {forms.map((form) => (
                <tr key={form.id} className="border-b border-border/60">
                  <td className="px-3 py-2 font-mono text-xs">{form.key}</td>
                  <td className="px-3 py-2">{form.name}</td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {form.description ?? "-"}
                  </td>
                  <td className="px-3 py-2">
                    <FormToggleButton formKey={form.key} isActive={form.is_active as boolean} />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/admin/contact/forms/${form.key}`}
                        className="underline underline-offset-4"
                      >
                        Bearbeiten
                      </Link>
                      <FormExportButton
                        formKey={form.key}
                        formName={form.name}
                      />
                      <FormDeleteButton formKey={form.key} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
