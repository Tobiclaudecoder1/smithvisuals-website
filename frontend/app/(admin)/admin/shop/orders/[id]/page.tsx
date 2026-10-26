import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import Loading from "@/components/layout/loading";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { getModuleConfig } from "@/lib/modules/module-store";
import { formatCents } from "@/lib/money";
import { getOrderById } from "@/lib/shop/repository";
import { Receipt } from "lucide-react";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrderStatusBadge } from "../orders-client";
import OrderStatusSelect from "./status-select";

// Nicht aus orders-client importieren: das Modul ist "use client", seine
// Exporte sind auf dem Server nur Client-Referenzen und nicht aufrufbar.
const formatDateTime = (value: Date) =>
  value.toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export const metadata = { title: "Bestellung | Admin" };

type OrderPageProps = { params: Promise<{ id: string }> };

export default async function AdminShopOrderPage({ params }: OrderPageProps) {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).shop) notFound();

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-8">
      <Suspense fallback={<Loading label="Bestellung wird geladen…" animation="spinner" />}>
        <OrderContent params={params} />
      </Suspense>
    </main>
  );
}

async function OrderContent({ params }: OrderPageProps) {
  noStore();

  const { id } = await params;
  const numId = Number.parseInt(id, 10);
  if (!Number.isInteger(numId)) notFound();

  const order = await getOrderById(numId);
  if (!order) notFound();

  return (
    <>
      <AdminPageHeader
        title={order.orderNumber}
        description={`${order.email} · ${formatDateTime(order.createdAt)}`}
        icon={<Receipt className="h-5 w-5" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Bestellungen", href: "/admin/shop/orders" },
          { label: order.orderNumber },
        ]}
        badge={<OrderStatusBadge status={order.status} />}
        actions={<OrderStatusSelect orderId={order.id} status={order.status} />}
      />

      <div className="space-y-6">
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Position</TableHead>
                <TableHead className="text-right">Einzelpreis</TableHead>
                <TableHead className="text-right">Menge</TableHead>
                <TableHead className="text-right">Summe</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {order.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    {item.productName}
                    {item.productSku && (
                      <div className="font-mono text-xs text-muted-foreground">
                        {item.productSku}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {formatCents(item.unitPriceCents, order.currency)}
                  </TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {formatCents(item.totalPriceCents, order.currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <dl className="ml-auto w-full max-w-xs space-y-1 text-sm">
          <SummaryRow label="Zwischensumme" value={formatCents(order.subtotalCents, order.currency)} />
          {order.discountCents > 0 && (
            <SummaryRow
              label={order.discountCode ? `Rabatt (${order.discountCode})` : "Rabatt"}
              value={`− ${formatCents(order.discountCents, order.currency)}`}
            />
          )}
          <div className="flex justify-between border-t pt-1 font-semibold">
            <dt>Gesamt</dt>
            <dd>{formatCents(order.totalCents, order.currency)}</dd>
          </div>
        </dl>

        <div className="grid gap-4 sm:grid-cols-2">
          <AddressCard title="Rechnungsadresse" address={order.billingAddress} />
          <AddressCard title="Lieferadresse" address={order.shippingAddress} />
        </div>

        <div className="rounded-lg border p-4 text-sm">
          <h2 className="mb-2 font-medium">Zahlung</h2>
          <dl className="space-y-1 text-muted-foreground">
            <SummaryRow label="Anbieter" value={order.paymentProvider} />
            <SummaryRow label="Referenz" value={order.paymentReference ?? "—"} />
          </dl>
        </div>
      </div>
    </>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd className="text-right break-all">{value}</dd>
    </div>
  );
}

const ADDRESS_LABELS: Record<string, string> = {
  name: "Name",
  company: "Firma",
  line1: "Straße",
  line2: "Adresszusatz",
  street: "Straße",
  postalCode: "PLZ",
  zip: "PLZ",
  city: "Ort",
  state: "Bundesland",
  country: "Land",
  phone: "Telefon",
};

/**
 * Adressen liegen als jsonb ohne festes Schema in der DB — deshalb generisch
 * gerendert statt gegen erfundene Felder. Bekannte Keys bekommen ein deutsches
 * Label, alles andere wird durchgereicht.
 */
function AddressCard({ title, address }: { title: string; address: unknown }) {
  const entries =
    address && typeof address === "object" && !Array.isArray(address)
      ? Object.entries(address as Record<string, unknown>).filter(
          ([, v]) => v !== null && v !== "" && v !== undefined,
        )
      : [];

  return (
    <div className="rounded-lg border p-4 text-sm">
      <h2 className="mb-2 font-medium">{title}</h2>
      {entries.length === 0 ? (
        <p className="text-muted-foreground">Nicht hinterlegt.</p>
      ) : (
        <dl className="space-y-1 text-muted-foreground">
          {entries.map(([key, value]) => (
            <SummaryRow key={key} label={ADDRESS_LABELS[key] ?? key} value={String(value)} />
          ))}
        </dl>
      )}
    </div>
  );
}
