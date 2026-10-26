"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { saveCustomerAction } from "@/lib/customers/admin-actions";
import {
  EMPTY_CUSTOMER_FORM,
  validateCustomer,
  type CustomerFormValues,
} from "@/lib/customers/admin-validation";
import { CUSTOMER_KINDS, CUSTOMER_KIND_LABELS, type Customer } from "@/lib/customers/types";
import { AlertTriangle, Loader2, Save } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

function toFormValues(customer: Customer | null): CustomerFormValues {
  if (!customer) return EMPTY_CUSTOMER_FORM;
  return {
    kind: (customer.kind === "company" ? "company" : "person"),
    name: customer.name,
    companyName: customer.companyName ?? "",
    email: customer.email ?? "",
    phone: customer.phone ?? "",
    billingStreet: customer.billingStreet ?? "",
    billingPostalCode: customer.billingPostalCode ?? "",
    billingCity: customer.billingCity ?? "",
    billingCountry: customer.billingCountry ?? "",
    shippingStreet: customer.shippingStreet ?? "",
    shippingPostalCode: customer.shippingPostalCode ?? "",
    shippingCity: customer.shippingCity ?? "",
    shippingCountry: customer.shippingCountry ?? "",
    vatId: customer.vatId ?? "",
    notes: customer.notes ?? "",
    isActive: customer.isActive,
  };
}

export default function CustomerForm({ customer }: { customer: Customer | null }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Ein Objekt statt 16 useState — die Felder sind alle gleich flach.
  const [form, setForm] = useState<CustomerFormValues>(() => toFormValues(customer));

  const set = <K extends keyof CustomerFormValues>(key: K, value: CustomerFormValues[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    // Komfort-Prüfung; die Server Action validiert unabhängig davon nochmal.
    const local = validateCustomer(form);
    if (local.error) {
      setError(local.error);
      return;
    }

    startTransition(async () => {
      const res = await saveCustomerAction(customer?.id ?? null, form);
      if (res.error) {
        setError(res.error);
        return;
      }
      // Neu angelegt: auf die Detailseite, damit Ansprechpartner erfassbar werden.
      router.push(customer ? "/admin/kunden" : `/admin/kunden/${res.id}`);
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

      <section className="space-y-4 rounded-xl border border-border bg-card p-4 md:p-5">
        <h3 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Stammdaten
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="kind">Art</Label>
            <select
              id="kind"
              value={form.kind}
              onChange={(e) => set("kind", e.target.value as CustomerFormValues["kind"])}
              className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
            >
              {CUSTOMER_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {CUSTOMER_KIND_LABELS[kind]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="name">{form.kind === "company" ? "Firmenname" : "Name"}</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => set("name", e.target.value)}
              required
            />
          </div>

          {form.kind === "person" && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="companyName">Firma (optional)</Label>
              <Input
                id="companyName"
                value={form.companyName}
                onChange={(e) => set("companyName", e.target.value)}
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label htmlFor="email">E-Mail</Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => set("email", e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="phone">Telefon</Label>
            <Input id="phone" value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="vatId">USt-IdNr.</Label>
            <Input id="vatId" value={form.vatId} onChange={(e) => set("vatId", e.target.value)} />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-4 md:p-5">
        <h3 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Rechnungsadresse
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="billingStreet">Straße und Hausnummer</Label>
            <Input
              id="billingStreet"
              value={form.billingStreet}
              onChange={(e) => set("billingStreet", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="billingPostalCode">PLZ</Label>
            <Input
              id="billingPostalCode"
              value={form.billingPostalCode}
              onChange={(e) => set("billingPostalCode", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="billingCity">Ort</Label>
            <Input
              id="billingCity"
              value={form.billingCity}
              onChange={(e) => set("billingCity", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="billingCountry">Land</Label>
            <Input
              id="billingCountry"
              value={form.billingCountry}
              onChange={(e) => set("billingCountry", e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-4 md:p-5">
        <div>
          <h3 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
            Abweichende Liefer-/Einsatzadresse
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Leer lassen, wenn sie mit der Rechnungsadresse übereinstimmt.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="shippingStreet">Straße und Hausnummer</Label>
            <Input
              id="shippingStreet"
              value={form.shippingStreet}
              onChange={(e) => set("shippingStreet", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shippingPostalCode">PLZ</Label>
            <Input
              id="shippingPostalCode"
              value={form.shippingPostalCode}
              onChange={(e) => set("shippingPostalCode", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shippingCity">Ort</Label>
            <Input
              id="shippingCity"
              value={form.shippingCity}
              onChange={(e) => set("shippingCity", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="shippingCountry">Land</Label>
            <Input
              id="shippingCountry"
              value={form.shippingCountry}
              onChange={(e) => set("shippingCountry", e.target.value)}
            />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-xl border border-border bg-card p-4 md:p-5">
        <div className="space-y-1.5">
          <Label htmlFor="notes">Interne Notizen</Label>
          <Textarea
            id="notes"
            rows={4}
            value={form.notes}
            onChange={(e) => set("notes", e.target.value)}
          />
        </div>
        <div className="flex items-center justify-between rounded-md border border-border px-3 py-2">
          <div>
            <p className="text-sm font-medium">Aktiv</p>
            <p className="text-xs text-muted-foreground">
              Archivierte Kunden bleiben erhalten (an ihnen hängen später Belege), tauchen aber
              nicht mehr in der Standardliste auf.
            </p>
          </div>
          <Switch checked={form.isActive} onCheckedChange={(v) => set("isActive", v)} />
        </div>
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
          ) : (
            <Save className="mr-1.5 h-4 w-4" />
          )}
          Speichern
        </Button>
        <Button asChild variant="outline" type="button">
          <Link href="/admin/kunden">Abbrechen</Link>
        </Button>
      </div>
    </form>
  );
}
