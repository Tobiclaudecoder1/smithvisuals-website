import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import Loading from "@/components/layout/loading";
import { getCustomerById } from "@/lib/customers/repository";
import type { CustomerWithContacts } from "@/lib/customers/types";
import { getModuleConfig } from "@/lib/modules/module-store";
import { Users } from "lucide-react";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CustomerContactsSection from "./customer-contacts";
import CustomerForm from "./customer-form";

export const metadata = { title: "Kunde | Admin" };

type CustomerPageProps = { params: Promise<{ id: string }> };

export default async function AdminCustomerPage({ params }: CustomerPageProps) {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).kunden) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-8">
      <AdminPageHeader
        title="Kunde"
        icon={<Users className="h-5 w-5" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Kunden", href: "/admin/kunden" },
          { label: "Bearbeiten" },
        ]}
      />
      <Suspense fallback={<Loading label="Kunde wird geladen…" animation="spinner" />}>
        <CustomerContent params={params} />
      </Suspense>
    </main>
  );
}

async function CustomerContent({ params }: CustomerPageProps) {
  noStore();

  const { id } = await params;

  let customer: CustomerWithContacts | null = null;
  if (id !== "new") {
    const numId = Number.parseInt(id, 10);
    if (!Number.isInteger(numId)) notFound();
    customer = await getCustomerById(numId);
    if (!customer) notFound();
  }

  return (
    <div className="space-y-6">
      <CustomerForm customer={customer} />
      {/* Ansprechpartner brauchen eine Kunden-ID — beim Anlegen erst nach dem
          ersten Speichern sichtbar. */}
      {customer && (
        <CustomerContactsSection customerId={customer.id} contacts={customer.contacts} />
      )}
    </div>
  );
}
