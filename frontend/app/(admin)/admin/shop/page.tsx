import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import Loading from "@/components/layout/loading";
import { Button } from "@/components/ui/button";
import { getModuleConfig } from "@/lib/modules/module-store";
import { listProducts } from "@/lib/shop/repository";
import { Package, Plus } from "lucide-react";
import { unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ShopProductsClient from "./products-client";

export const metadata = { title: "Shop-Produkte | Admin" };

export default async function AdminShopProductsPage() {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).shop) notFound();

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <AdminPageHeader
        title="Produkte"
        description="Artikel des Shops — Preise, Bestand und Sichtbarkeit."
        icon={<Package className="h-5 w-5" />}
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Shop" }, { label: "Produkte" }]}
        actions={
          <Button asChild>
            <Link href="/admin/shop/new">
              <Plus className="mr-1.5 h-4 w-4" /> Neues Produkt
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<Loading label="Produkte werden geladen…" animation="spinner" />}>
        <ProductsContent />
      </Suspense>
    </main>
  );
}

async function ProductsContent() {
  noStore();

  const products = await listProducts();
  return <ShopProductsClient products={products} />;
}
