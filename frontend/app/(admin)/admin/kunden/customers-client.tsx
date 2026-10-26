"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { setCustomerActiveAction } from "@/lib/customers/admin-actions";
import { CUSTOMER_KIND_LABELS, formatAddress, type Customer } from "@/lib/customers/types";
import { AlertTriangle, ArchiveRestore, ArchiveX, Pencil, Search, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

export default function CustomersClient({
  customers,
  search,
  includeInactive,
}: {
  customers: Customer[];
  search: string;
  includeInactive: boolean;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSetActive(id: number, isActive: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await setCustomerActiveAction(id, isActive);
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Suche läuft serverseitig (die Liste ist auf 500 Zeilen gedeckelt, ein
          Filter im Browser würde alles darüber stillschweigend verstecken).
          Deshalb ein normales GET-Formular statt State. */}
      <form method="get" className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-sm flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            name="q"
            defaultValue={search}
            placeholder="Name, Firma, E-Mail oder Ort suchen…"
            className="pl-9"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            name="archiv"
            value="1"
            defaultChecked={includeInactive}
            className="h-4 w-4 rounded border-input"
          />
          Archivierte anzeigen
        </label>
        <Button type="submit" variant="outline">
          Suchen
        </Button>
      </form>

      {customers.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border py-12 text-center">
          <Users className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {search ? "Keine Kunden zu dieser Suche." : "Noch keine Kunden angelegt."}
          </p>
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Art</TableHead>
              <TableHead>Kontakt</TableHead>
              <TableHead>Adresse</TableHead>
              <TableHead className="text-right">Aktionen</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.map((customer) => (
              <TableRow key={customer.id} className={customer.isActive ? undefined : "opacity-60"}>
                <TableCell>
                  <Link
                    href={`/admin/kunden/${customer.id}`}
                    className="font-medium hover:underline"
                  >
                    {customer.name}
                  </Link>
                  {customer.companyName && (
                    <p className="text-xs text-muted-foreground">{customer.companyName}</p>
                  )}
                  {!customer.isActive && (
                    <Badge variant="outline" className="mt-1">
                      Archiviert
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {CUSTOMER_KIND_LABELS[customer.kind as keyof typeof CUSTOMER_KIND_LABELS] ??
                    customer.kind}
                </TableCell>
                <TableCell className="text-sm">
                  {customer.email && <div>{customer.email}</div>}
                  {customer.phone && (
                    <div className="text-muted-foreground">{customer.phone}</div>
                  )}
                  {!customer.email && !customer.phone && (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {formatAddress(
                    customer.billingStreet,
                    customer.billingPostalCode,
                    customer.billingCity,
                    customer.billingCountry,
                  ) || "—"}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button asChild variant="ghost" size="icon" title="Bearbeiten">
                      <Link href={`/admin/kunden/${customer.id}`}>
                        <Pencil className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={isPending}
                      title={customer.isActive ? "Archivieren" : "Wiederherstellen"}
                      onClick={() => handleSetActive(customer.id, !customer.isActive)}
                    >
                      {customer.isActive ? (
                        <ArchiveX className="h-4 w-4" />
                      ) : (
                        <ArchiveRestore className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  );
}
