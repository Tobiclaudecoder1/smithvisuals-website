import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import Loading from "@/components/layout/loading";
import { Button } from "@/components/ui/button";
import { listCustomers } from "@/lib/customers/repository";
import { getModuleConfig } from "@/lib/modules/module-store";
import { Plus, Users } from "lucide-react";
import { unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import CustomersClient from "./customers-client";

export const metadata = { title: "Kunden | Admin" };

type CustomersPageProps = {
  searchParams: Promise<{ q?: string; archiv?: string }>;
};

export default async function AdminCustomersPage({ searchParams }: CustomersPageProps) {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).kunden) notFound();

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <AdminPageHeader
        title="Kunden"
        description="Stammdaten für Privat- und Firmenkunden — Grundlage für Belege und Aufträge."
        icon={<Users className="h-5 w-5" />}
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Kunden" }]}
        actions={
          <Button asChild>
            <Link href="/admin/kunden/new">
              <Plus className="mr-1.5 h-4 w-4" /> Neuer Kunde
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<Loading label="Kunden werden geladen…" animation="spinner" />}>
        <CustomersContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function CustomersContent({ searchParams }: CustomersPageProps) {
  noStore();

  const { q = "", archiv } = await searchParams;
  const includeInactive = archiv === "1";

  const customers = await listCustomers({ search: q, includeInactive });

  return <CustomersClient customers={customers} search={q} includeInactive={includeInactive} />;
}
