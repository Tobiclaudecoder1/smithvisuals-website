import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import Loading from "@/components/layout/loading";
import { getModuleConfig } from "@/lib/modules/module-store";
import { listDiscounts } from "@/lib/shop/repository";
import { Tag } from "lucide-react";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ShopDiscountsClient from "./discounts-client";

export const metadata = { title: "Rabattcodes | Admin" };

export default async function AdminShopDiscountsPage() {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).shop) notFound();

  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-8">
      <AdminPageHeader
        title="Rabattcodes"
        description="Prozentuale oder feste Nachlässe mit Laufzeit und Einlösungslimit."
        icon={<Tag className="h-5 w-5" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Shop", href: "/admin/shop" },
          { label: "Rabattcodes" },
        ]}
      />
      <Suspense fallback={<Loading label="Rabattcodes werden geladen…" animation="spinner" />}>
        <DiscountsContent />
      </Suspense>
    </main>
  );
}

async function DiscountsContent() {
  noStore();

  const discounts = await listDiscounts();
  return <ShopDiscountsClient discounts={discounts} />;
}
