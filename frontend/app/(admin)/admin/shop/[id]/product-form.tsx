"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { saveProductAction } from "@/lib/shop/admin-actions";
import { formatCentsForInput, parseEuroToCents } from "@/lib/money";
import type { ProductFormValues } from "@/lib/shop/admin-validation";
import type { ShopProduct } from "@/lib/shop/types";
import { AlertTriangle, Loader2, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

/** "Sommer T-Shirt" → "sommer-t-shirt" */
function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function ProductForm({ product }: { product: ShopProduct | null }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [sku, setSku] = useState(product?.sku ?? "");
  const [shortDescription, setShortDescription] = useState(product?.shortDescription ?? "");
  const [description, setDescription] = useState(product?.description ?? "");
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? "");
  const [currency, setCurrency] = useState(product?.currency ?? "EUR");
  // Preise stehen in der DB als Cent-Integer, im Formular als Euro-Text.
  const [price, setPrice] = useState(
    product ? formatCentsForInput(product.priceCents) : "",
  );
  const [compareAtPrice, setCompareAtPrice] = useState(
    product?.compareAtPriceCents != null ? formatCentsForInput(product.compareAtPriceCents) : "",
  );
  const [vatRate, setVatRate] = useState(product?.vatRate ?? "19.00");
  const [inventoryCount, setInventoryCount] = useState(String(product?.inventoryCount ?? 0));
  const [trackInventory, setTrackInventory] = useState(product?.trackInventory ?? true);
  const [allowBackorder, setAllowBackorder] = useState(product?.allowBackorder ?? false);
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [sortOrder, setSortOrder] = useState(String(product?.sortOrder ?? 0));

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const priceCents = parseEuroToCents(price);
    if (priceCents === null) {
      setError("Bitte einen gültigen Preis angeben (z. B. 12,99).");
      return;
    }
    const compareAtPriceCents = compareAtPrice.trim() ? parseEuroToCents(compareAtPrice) : null;
    if (compareAtPrice.trim() && compareAtPriceCents === null) {
      setError("Bitte einen gültigen Streichpreis angeben (z. B. 19,99).");
      return;
    }

    const values: ProductFormValues = {
      name,
      slug,
      sku,
      shortDescription,
      description,
      imageUrl,
      currency,
      priceCents,
      compareAtPriceCents,
      vatRate,
      inventoryCount: Number.parseInt(inventoryCount, 10),
      trackInventory,
      allowBackorder,
      isActive,
      sortOrder: Number.parseInt(sortOrder, 10),
    };

    if (!Number.isInteger(values.inventoryCount)) {
      setError("Der Bestand muss eine ganze Zahl sein.");
      return;
    }
    if (!Number.isInteger(values.sortOrder)) {
      setError("Die Sortierung muss eine ganze Zahl sein.");
      return;
    }

    startTransition(async () => {
      const res = await saveProductAction(product?.id ?? null, values);
      if (res.error) {
        setError(res.error);
        return;
      }
      router.push("/admin/shop");
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="slug">Slug</Label>
          <Input
            id="slug"
            value={slug}
            onChange={(e) => {
              setSlugTouched(true);
              setSlug(e.target.value);
            }}
            required
          />
          <p className="text-xs text-muted-foreground">Muss eindeutig sein.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sku">SKU (Artikelnummer)</Label>
          <Input id="sku" value={sku} onChange={(e) => setSku(e.target.value)} required />
          <p className="text-xs text-muted-foreground">Muss eindeutig sein.</p>
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="shortDescription">Kurzbeschreibung</Label>
          <Input
            id="shortDescription"
            value={shortDescription}
            onChange={(e) => setShortDescription(e.target.value)}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="description">Beschreibung</Label>
          <Textarea
            id="description"
            rows={6}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="imageUrl">Bild-URL</Label>
          <Input
            id="imageUrl"
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://…"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="price">Preis (Euro)</Label>
          <Input
            id="price"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="12,99"
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="compareAtPrice">Streichpreis (Euro, optional)</Label>
          <Input
            id="compareAtPrice"
            inputMode="decimal"
            value={compareAtPrice}
            onChange={(e) => setCompareAtPrice(e.target.value)}
            placeholder="19,99"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="currency">Währung</Label>
          <Input
            id="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            maxLength={3}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="vatRate">Steuersatz (%)</Label>
          <Input id="vatRate" value={vatRate} onChange={(e) => setVatRate(e.target.value)} />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="inventoryCount">Bestand</Label>
          <Input
            id="inventoryCount"
            type="number"
            min={0}
            step={1}
            value={inventoryCount}
            onChange={(e) => setInventoryCount(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sortOrder">Sortierung</Label>
          <Input
            id="sortOrder"
            type="number"
            step={1}
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-3 rounded-lg border p-4">
        <ToggleRow
          id="trackInventory"
          label="Bestand verwalten"
          hint="Aus: Produkt ist immer verfügbar."
          checked={trackInventory}
          onChange={setTrackInventory}
        />
        <ToggleRow
          id="allowBackorder"
          label="Nachbestellung erlauben"
          hint="Bestellbar, auch wenn der Bestand 0 ist."
          checked={allowBackorder}
          onChange={setAllowBackorder}
        />
        <ToggleRow
          id="isActive"
          label="Aktiv"
          hint="Nur aktive Produkte erscheinen im Shop."
          checked={isActive}
          onChange={setIsActive}
        />
      </div>

      <div className="flex items-center gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-1.5 h-4 w-4" />
          )}
          Speichern
        </Button>
        <Button asChild type="button" variant="ghost">
          <Link href="/admin/shop">Abbrechen</Link>
        </Button>
      </div>
    </form>
  );
}

function ToggleRow({
  id,
  label,
  hint,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <Label htmlFor={id}>{label}</Label>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
