import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import Loading from "@/components/layout/loading";
import { getModuleConfig } from "@/lib/modules/module-store";
import { listOrders } from "@/lib/shop/repository";
import { SHOP_ORDER_STATUSES, type ShopOrderStatus } from "@/lib/shop/types";
import { Receipt } from "lucide-react";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ShopOrdersClient from "./orders-client";

export const metadata = { title: "Bestellungen | Admin" };

type OrdersPageProps = { searchParams: Promise<{ status?: string }> };

export default async function AdminShopOrdersPage({ searchParams }: OrdersPageProps) {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).shop) notFound();

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <AdminPageHeader
        title="Bestellungen"
        description="Eingegangene Bestellungen. Löschen ist bewusst nicht möglich — Buchhaltung."
        icon={<Receipt className="h-5 w-5" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Shop", href: "/admin/shop" },
          { label: "Bestellungen" },
        ]}
      />
      <Suspense fallback={<Loading label="Bestellungen werden geladen…" animation="spinner" />}>
        <OrdersContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function OrdersContent({ searchParams }: OrdersPageProps) {
  noStore();

  const { status } = await searchParams;
  const activeStatus = SHOP_ORDER_STATUSES.includes(status as ShopOrderStatus)
    ? (status as ShopOrderStatus)
    : null;

  const orders = await listOrders(activeStatus ? { status: activeStatus } : {});
  return <ShopOrdersClient orders={orders} activeStatus={activeStatus} />;
}
