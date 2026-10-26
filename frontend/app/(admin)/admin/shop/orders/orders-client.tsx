"use client";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatCents } from "@/lib/money";
import {
  SHOP_ORDER_STATUSES,
  SHOP_ORDER_STATUS_LABELS,
  type ShopOrder,
  type ShopOrderStatus,
} from "@/lib/shop/types";
import { cn } from "@/lib/utils";
import { Receipt, Search } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

const STATUS_VARIANT: Record<ShopOrderStatus, "default" | "secondary" | "destructive" | "outline"> =
  {
    pending: "outline",
    paid: "default",
    fulfilled: "secondary",
    cancelled: "destructive",
    refunded: "destructive",
  };

export function OrderStatusBadge({ status }: { status: string }) {
  const known = SHOP_ORDER_STATUSES.includes(status as ShopOrderStatus)
    ? (status as ShopOrderStatus)
    : null;
  return (
    <Badge variant={known ? STATUS_VARIANT[known] : "outline"}>
      {known ? SHOP_ORDER_STATUS_LABELS[known] : status}
    </Badge>
  );
}

function formatDateTime(value: Date | string): string {
  return new Date(value).toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ShopOrdersClient({
  orders,
  activeStatus,
}: {
  orders: ShopOrder[];
  activeStatus: ShopOrderStatus | null;
}) {
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter(
      (o) =>
        o.orderNumber.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        (o.customerName?.toLowerCase().includes(q) ?? false),
    );
  }, [orders, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <FilterChip href="/admin/shop/orders" active={activeStatus === null} label="Alle" />
        {SHOP_ORDER_STATUSES.map((s) => (
          <FilterChip
            key={s}
            href={`/admin/shop/orders?status=${s}`}
            active={activeStatus === s}
            label={SHOP_ORDER_STATUS_LABELS[s]}
          />
        ))}
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Bestellnummer, E-Mail oder Name…"
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-16 text-center">
          <Receipt className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Keine Bestellungen gefunden.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Bestellnummer</TableHead>
                <TableHead>E-Mail</TableHead>
                <TableHead className="text-right">Summe</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Datum</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((o) => (
                <TableRow key={o.id}>
                  <TableCell>
                    <Link
                      href={`/admin/shop/orders/${o.id}`}
                      className="font-mono text-sm font-medium hover:underline"
                    >
                      {o.orderNumber}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {o.email}
                    {o.customerName && (
                      <div className="text-xs text-muted-foreground">{o.customerName}</div>
                    )}
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {formatCents(o.totalCents, o.currency)}
                  </TableCell>
                  <TableCell>
                    <OrderStatusBadge status={o.status} />
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                    {formatDateTime(o.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}

function FilterChip({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "rounded-full border px-3 py-1 text-xs transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "text-muted-foreground hover:bg-muted",
      )}
    >
      {label}
    </Link>
  );
}
