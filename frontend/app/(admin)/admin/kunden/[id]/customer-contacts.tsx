"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  deleteCustomerContactAction,
  saveCustomerContactAction,
} from "@/lib/customers/admin-actions";
import type { CustomerContactFormValues } from "@/lib/customers/admin-validation";
import type { CustomerContact } from "@/lib/customers/types";
import { AlertTriangle, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const EMPTY: CustomerContactFormValues = { name: "", role: "", email: "", phone: "", notes: "" };

export default function CustomerContactsSection({
  customerId,
  contacts,
}: {
  customerId: number;
  contacts: CustomerContact[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<CustomerContactFormValues>(EMPTY);

  const set = <K extends keyof CustomerContactFormValues>(
    key: K,
    value: CustomerContactFormValues[K],
  ) => setDraft((prev) => ({ ...prev, [key]: value }));

  function handleAdd() {
    setError(null);
    startTransition(async () => {
      const res = await saveCustomerContactAction(customerId, null, draft);
      if (res.error) {
        setError(res.error);
        return;
      }
      setDraft(EMPTY);
      router.refresh();
    });
  }

  function handleDelete(contactId: number) {
    setError(null);
    startTransition(async () => {
      const res = await deleteCustomerContactAction(customerId, contactId);
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <section className="space-y-4 rounded-xl border border-border bg-card p-4 md:p-5">
      <div>
        <h3 className="text-sm font-medium uppercase tracking-wide text-muted-foreground">
          Ansprechpartner
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Vor allem für Firmenkunden — wer im Betrieb zuständig ist.
        </p>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {contacts.length > 0 && (
        <ul className="divide-y divide-border rounded-md border border-border">
          {contacts.map((contact) => (
            <li key={contact.id} className="flex items-center justify-between gap-3 px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {contact.name}
                  {contact.role && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      {contact.role}
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {[contact.email, contact.phone].filter(Boolean).join(" · ") || "—"}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                disabled={isPending}
                title="Ansprechpartner löschen"
                onClick={() => handleDelete(contact.id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="contact-name">Name</Label>
          <Input
            id="contact-name"
            value={draft.name}
            onChange={(e) => set("name", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact-role">Rolle</Label>
          <Input
            id="contact-role"
            value={draft.role}
            onChange={(e) => set("role", e.target.value)}
            placeholder="Einkauf, Buchhaltung …"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact-email">E-Mail</Label>
          <Input
            id="contact-email"
            type="email"
            value={draft.email}
            onChange={(e) => set("email", e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="contact-phone">Telefon</Label>
          <Input
            id="contact-phone"
            value={draft.phone}
            onChange={(e) => set("phone", e.target.value)}
          />
        </div>
      </div>

      <Button type="button" variant="outline" disabled={isPending} onClick={handleAdd}>
        <Plus className="mr-1.5 h-4 w-4" /> Ansprechpartner hinzufügen
      </Button>
    </section>
  );
}
