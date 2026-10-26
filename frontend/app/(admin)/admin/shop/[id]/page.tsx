import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import Loading from "@/components/layout/loading";
import { getModuleConfig } from "@/lib/modules/module-store";
import { getProductById } from "@/lib/shop/repository";
import type { ShopProduct } from "@/lib/shop/types";
import { Package } from "lucide-react";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ProductForm from "./product-form";

export const metadata = { title: "Produkt | Admin" };

type ProductPageProps = { params: Promise<{ id: string }> };

export default async function AdminShopProductPage({ params }: ProductPageProps) {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).shop) notFound();

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-8">
      <AdminPageHeader
        title="Produkt"
        icon={<Package className="h-5 w-5" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Produkte", href: "/admin/shop" },
          { label: "Bearbeiten" },
        ]}
      />
      <Suspense fallback={<Loading label="Produkt wird geladen…" animation="spinner" />}>
        <ProductContent params={params} />
      </Suspense>
    </main>
  );
}

async function ProductContent({ params }: ProductPageProps) {
  noStore();

  const { id } = await params;

  let product: ShopProduct | null = null;
  if (id !== "new") {
    const numId = Number.parseInt(id, 10);
    if (!Number.isInteger(numId)) notFound();
    product = await getProductById(numId);
    if (!product) notFound();
  }

  return <ProductForm product={product} />;
}
