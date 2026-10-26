"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteProductAction, toggleProductActiveAction } from "@/lib/shop/admin-actions";
import { formatCents } from "@/lib/money";
import type { ShopProduct } from "@/lib/shop/types";
import { AlertTriangle, Package, Pencil, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";

export default function ShopProductsClient({ products }: { products: ShopProduct[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q),
    );
  }, [products, search]);

  function handleToggle(id: number, isActive: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await toggleProductActiveAction(id, isActive);
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  function handleDelete(id: number) {
    setError(null);
    startTransition(async () => {
      const res = await deleteProductAction(id);
      if (res.error) setError(res.error);
      else {
        setDeleteId(null);
        router.refresh();
      }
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

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Name, SKU oder Slug suchen…"
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-16 text-center">
          <Package className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            {products.length === 0
              ? "Noch keine Produkte angelegt."
              : "Keine Produkte passen zur Suche."}
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Produkt</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead className="text-right">Preis</TableHead>
                <TableHead className="text-right">Bestand</TableHead>
                <TableHead>Aktiv</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    <Link href={`/admin/shop/${p.id}`} className="font-medium hover:underline">
                      {p.name}
                    </Link>
                    <div className="text-xs text-muted-foreground">/{p.slug}</div>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    {formatCents(p.priceCents, p.currency)}
                    {p.compareAtPriceCents !== null && (
                      <div className="text-xs text-muted-foreground line-through">
                        {formatCents(p.compareAtPriceCents, p.currency)}
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {p.trackInventory ? (
                      <Badge variant={p.inventoryCount > 0 ? "secondary" : "destructive"}>
                        {p.inventoryCount}
                      </Badge>
                    ) : (
                      <span className="text-xs text-muted-foreground">unbegrenzt</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Switch
                      checked={p.isActive}
                      disabled={isPending}
                      onCheckedChange={(next) => handleToggle(p.id, next)}
                      aria-label={`Produkt ${p.name} ${p.isActive ? "deaktivieren" : "aktivieren"}`}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    {deleteId === p.id ? (
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-xs text-muted-foreground">Wirklich löschen?</span>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isPending}
                          onClick={() => handleDelete(p.id)}
                        >
                          Ja
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setDeleteId(null)}>
                          Nein
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-1">
                        <Button asChild size="sm" variant="ghost">
                          <Link href={`/admin/shop/${p.id}`} aria-label={`${p.name} bearbeiten`}>
                            <Pencil className="h-4 w-4" />
                          </Link>
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteId(p.id)}
                          aria-label={`${p.name} löschen`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    )}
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
