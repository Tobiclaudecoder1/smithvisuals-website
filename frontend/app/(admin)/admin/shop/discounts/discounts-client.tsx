"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { deleteDiscountAction, saveDiscountAction } from "@/lib/shop/admin-actions";
import { toDateTimeLocal, type DiscountFormValues } from "@/lib/shop/admin-validation";
import { formatCents, formatCentsForInput, parseEuroToCents } from "@/lib/money";
import {
  SHOP_DISCOUNT_TYPES,
  SHOP_DISCOUNT_TYPE_LABELS,
  type ShopDiscount,
  type ShopDiscountType,
} from "@/lib/shop/types";
import { AlertTriangle, Loader2, Pencil, Plus, Save, Tag, Trash2, X } from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

type FormState = {
  code: string;
  discountType: ShopDiscountType;
  /** Prozentwert als Text, bei "fixed" ein Euro-Betrag. */
  amount: string;
  currency: string;
  minimumOrder: string;
  maxRedemptions: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
};

const EMPTY_FORM: FormState = {
  code: "",
  discountType: "percentage",
  amount: "",
  currency: "EUR",
  minimumOrder: "",
  maxRedemptions: "",
  startsAt: "",
  endsAt: "",
  isActive: true,
};

function toFormState(d: ShopDiscount): FormState {
  const type: ShopDiscountType = d.discountType === "fixed" ? "fixed" : "percentage";
  return {
    code: d.code,
    discountType: type,
    amount: type === "fixed" ? formatCentsForInput(d.amount) : String(d.amount),
    currency: d.currency,
    minimumOrder: d.minimumOrderCents ? formatCentsForInput(d.minimumOrderCents) : "",
    maxRedemptions: d.maxRedemptions === null ? "" : String(d.maxRedemptions),
    startsAt: toDateTimeLocal(d.startsAt),
    endsAt: toDateTimeLocal(d.endsAt),
    isActive: d.isActive,
  };
}

export default function ShopDiscountsClient({ discounts }: { discounts: ShopDiscount[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [editId, setEditId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  function openNew() {
    setError(null);
    setEditId(null);
    setForm({ ...EMPTY_FORM });
  }

  function openEdit(d: ShopDiscount) {
    setError(null);
    setEditId(d.id);
    setForm(toFormState(d));
  }

  function closeForm() {
    setForm(null);
    setEditId(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form) return;
    setError(null);

    // Prozent bleibt eine ganze Zahl, ein fester Rabatt ist Euro → Cent.
    const amount =
      form.discountType === "fixed"
        ? parseEuroToCents(form.amount)
        : Number.parseInt(form.amount.trim(), 10);
    if (amount === null || !Number.isInteger(amount)) {
      setError(
        form.discountType === "fixed"
          ? "Bitte einen gültigen Rabattbetrag angeben (z. B. 5,00)."
          : "Bitte einen gültigen Prozentwert angeben (1–100).",
      );
      return;
    }

    const minimumOrderCents = form.minimumOrder.trim()
      ? parseEuroToCents(form.minimumOrder)
      : 0;
    if (minimumOrderCents === null) {
      setError("Bitte einen gültigen Mindestbestellwert angeben (z. B. 50,00).");
      return;
    }

    const maxRedemptions = form.maxRedemptions.trim()
      ? Number.parseInt(form.maxRedemptions.trim(), 10)
      : null;
    if (maxRedemptions !== null && !Number.isInteger(maxRedemptions)) {
      setError("Die maximale Einlösungszahl muss eine ganze Zahl sein.");
      return;
    }

    const values: DiscountFormValues = {
      code: form.code,
      discountType: form.discountType,
      amount,
      currency: form.currency,
      minimumOrderCents,
      maxRedemptions,
      startsAt: form.startsAt,
      endsAt: form.endsAt,
      isActive: form.isActive,
    };

    startTransition(async () => {
      const res = await saveDiscountAction(editId, values);
      if (res.error) {
        setError(res.error);
        return;
      }
      closeForm();
      router.refresh();
    });
  }

  function handleDelete(id: number) {
    setError(null);
    startTransition(async () => {
      const res = await deleteDiscountAction(id);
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

      {form ? (
        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">
              {editId ? "Rabattcode bearbeiten" : "Neuer Rabattcode"}
            </h2>
            <Button type="button" size="sm" variant="ghost" onClick={closeForm}>
              <X className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="code">Code</Label>
              <Input
                id="code"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                placeholder="SOMMER10"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="discountType">Typ</Label>
              <Select
                value={form.discountType}
                onValueChange={(v) =>
                  setForm({ ...form, discountType: v as ShopDiscountType, amount: "" })
                }
              >
                <SelectTrigger id="discountType">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SHOP_DISCOUNT_TYPES.map((t) => (
                    <SelectItem key={t} value={t}>
                      {SHOP_DISCOUNT_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="amount">
                {form.discountType === "fixed" ? "Rabattbetrag (Euro)" : "Rabatt (Prozent)"}
              </Label>
              <Input
                id="amount"
                inputMode="decimal"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder={form.discountType === "fixed" ? "5,00" : "10"}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="currency">Währung</Label>
              <Input
                id="currency"
                maxLength={3}
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="minimumOrder">Mindestbestellwert (Euro)</Label>
              <Input
                id="minimumOrder"
                inputMode="decimal"
                value={form.minimumOrder}
                onChange={(e) => setForm({ ...form, minimumOrder: e.target.value })}
                placeholder="0,00"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="maxRedemptions">Max. Einlösungen</Label>
              <Input
                id="maxRedemptions"
                type="number"
                min={1}
                step={1}
                value={form.maxRedemptions}
                onChange={(e) => setForm({ ...form, maxRedemptions: e.target.value })}
                placeholder="unbegrenzt"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="startsAt">Gültig ab</Label>
              <Input
                id="startsAt"
                type="datetime-local"
                value={form.startsAt}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="endsAt">Gültig bis</Label>
              <Input
                id="endsAt"
                type="datetime-local"
                value={form.endsAt}
                onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-md border p-3">
            <Label htmlFor="isActive">Aktiv</Label>
            <Switch
              id="isActive"
              checked={form.isActive}
              onCheckedChange={(v) => setForm({ ...form, isActive: v })}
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
            <Button type="button" variant="ghost" onClick={closeForm}>
              Abbrechen
            </Button>
          </div>
        </form>
      ) : (
        <Button onClick={openNew}>
          <Plus className="mr-1.5 h-4 w-4" /> Neuer Rabattcode
        </Button>
      )}

      {discounts.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-16 text-center">
          <Tag className="h-8 w-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Noch keine Rabattcodes angelegt.</p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Rabatt</TableHead>
                <TableHead>Bedingungen</TableHead>
                <TableHead>Laufzeit</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aktionen</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {discounts.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-mono text-sm font-medium">{d.code}</TableCell>
                  <TableCell>
                    {d.discountType === "fixed"
                      ? formatCents(d.amount, d.currency)
                      : `${d.amount} %`}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {d.minimumOrderCents > 0 && (
                      <div>ab {formatCents(d.minimumOrderCents, d.currency)}</div>
                    )}
                    <div>
                      {d.redeemedCount}
                      {d.maxRedemptions === null ? " Einlösungen" : ` / ${d.maxRedemptions}`}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {formatRange(d.startsAt, d.endsAt)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={d.isActive ? "default" : "outline"}>
                      {d.isActive ? "Aktiv" : "Inaktiv"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {deleteId === d.id ? (
                      <div className="flex items-center justify-end gap-2">
                        <span className="text-xs text-muted-foreground">Wirklich löschen?</span>
                        <Button
                          size="sm"
                          variant="destructive"
                          disabled={isPending}
                          onClick={() => handleDelete(d.id)}
                        >
                          Ja
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setDeleteId(null)}>
                          Nein
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-1">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => openEdit(d)}
                          aria-label={`${d.code} bearbeiten`}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setDeleteId(d.id)}
                          aria-label={`${d.code} löschen`}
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

function formatRange(startsAt: Date | null, endsAt: Date | null): string {
  const fmt = (d: Date) =>
    new Date(d).toLocaleDateString("de-DE", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  if (!startsAt && !endsAt) return "unbegrenzt";
  if (startsAt && endsAt) return `${fmt(startsAt)} – ${fmt(endsAt)}`;
  return startsAt ? `ab ${fmt(startsAt)}` : `bis ${fmt(endsAt as Date)}`;
}
