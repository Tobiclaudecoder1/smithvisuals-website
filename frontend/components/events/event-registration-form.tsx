"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EventRegistrationFormField } from "@/lib/events/types";

type Props = {
  slug: string;
  registrationType: "participant" | "spectator" | "both";
  fields: EventRegistrationFormField[];
  /** Roles whose capacity is already used up — registering still works, it lands on the waitlist. */
  full: { participant: boolean; spectator: boolean };
  /** Per select field label: options already at their `option_capacities` limit. */
  fullOptions: Record<string, string[]>;
};

const inputCls =
  "h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring";

function Req() {
  return (
    <span aria-hidden className="ml-0.5 text-red-500">
      *
    </span>
  );
}

export default function EventRegistrationForm({
  slug,
  registrationType,
  fields,
  full,
  fullOptions,
}: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [role, setRole] = useState<"participant" | "spectator">(
    registrationType === "spectator" ? "spectator" : "participant",
  );
  // Keyed by field label — that is what the API reads out of `form_data`.
  const [values, setValues] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<"registered" | "waitlist" | null>(null);

  const set = (label: string, v: string) => setValues((p) => ({ ...p, [label]: v }));

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const form_data: Record<string, string> = {};
      for (const f of fields) {
        form_data[f.label] =
          f.field_type === "checkbox" ? (values[f.label] === "true" ? "true" : "false") : (values[f.label] ?? "");
      }
      const res = await fetch(`/api/public/events/${encodeURIComponent(slug)}/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          role,
          notes: notes || null,
          form_data: fields.length > 0 ? form_data : null,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Anmeldung fehlgeschlagen");
      setDone(data.status === "waitlist" ? "waitlist" : "registered");
    } catch (err: unknown) {
      console.error("[events] registration failed", err);
      setError(err instanceof Error ? err.message : "Anmeldung fehlgeschlagen");
    } finally {
      setSubmitting(false);
    }
  }

  if (done) {
    return (
      <div className="rounded-xl border border-accent/40 bg-accent/5 p-6">
        <h2 className="text-lg font-bold text-primary">
          {done === "waitlist" ? "Du stehst auf der Warteliste" : "Anmeldung eingegangen"}
        </h2>
        <p className="mt-2 leading-relaxed text-foreground/75">
          {done === "waitlist"
            ? "Der Termin ist ausgebucht. Wir melden uns, sobald ein Platz frei wird."
            : "Danke! Wir haben deine Anmeldung erhalten und melden uns per E-Mail."}
        </p>
      </div>
    );
  }

  const roleFull = role === "spectator" ? full.spectator : full.participant;

  return (
    <form onSubmit={onSubmit} className="rounded-xl border border-border bg-background p-6 sm:p-7">
      <h2 className="text-2xl font-bold tracking-tight text-primary">Anmeldung</h2>
      {roleFull ? (
        <p className="mt-3 rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-foreground/80">
          Alle Plätze sind belegt — deine Anmeldung landet auf der Warteliste.
        </p>
      ) : null}

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="reg-name">
            Name
            <Req />
          </Label>
          <Input
            id="reg-name"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="reg-email">
            E-Mail
            <Req />
          </Label>
          <Input
            id="reg-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>

        {registrationType === "both" ? (
          <div className="grid gap-2">
            <Label htmlFor="reg-role">Ich melde mich an als</Label>
            <select
              id="reg-role"
              className={inputCls}
              value={role}
              onChange={(e) => setRole(e.target.value === "spectator" ? "spectator" : "participant")}
            >
              <option value="participant">Teilnehmer:in</option>
              <option value="spectator">Zuschauer:in</option>
            </select>
          </div>
        ) : null}

        {fields.map((f) => {
          const id = `reg-field-${f.id}`;
          const value = values[f.label] ?? "";
          if (f.field_type === "textarea") {
            return (
              <div key={f.id} className="grid gap-2 sm:col-span-2">
                <Label htmlFor={id}>
                  {f.label}
                  {f.required && <Req />}
                </Label>
                <textarea
                  id={id}
                  required={f.required}
                  placeholder={f.placeholder ?? undefined}
                  value={value}
                  onChange={(e) => set(f.label, e.target.value)}
                  className="min-h-[120px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
                />
              </div>
            );
          }
          if (f.field_type === "select") {
            const soldOut = fullOptions[f.label] ?? [];
            return (
              <div key={f.id} className="grid gap-2">
                <Label htmlFor={id}>
                  {f.label}
                  {f.required && <Req />}
                </Label>
                <select
                  id={id}
                  required={f.required}
                  className={inputCls}
                  value={value}
                  onChange={(e) => set(f.label, e.target.value)}
                >
                  <option value="">Bitte wählen</option>
                  {(f.options ?? []).map((o) => (
                    <option key={o} value={o}>
                      {soldOut.includes(o) ? `${o} (ausgebucht — Warteliste)` : o}
                    </option>
                  ))}
                </select>
              </div>
            );
          }
          if (f.field_type === "checkbox") {
            return (
              <div key={f.id} className="flex items-start gap-2 sm:col-span-2">
                <input
                  id={id}
                  type="checkbox"
                  required={f.required}
                  checked={value === "true"}
                  onChange={(e) => set(f.label, e.target.checked ? "true" : "false")}
                  className="mt-1 h-4 w-4 rounded border-input accent-primary"
                />
                <Label htmlFor={id} className="font-normal">
                  {f.label}
                  {f.required && <Req />}
                </Label>
              </div>
            );
          }
          return (
            <div key={f.id} className="grid gap-2">
              <Label htmlFor={id}>
                {f.label}
                {f.required && <Req />}
              </Label>
              <Input
                id={id}
                type={f.field_type === "number" ? "number" : "text"}
                required={f.required}
                placeholder={f.placeholder ?? undefined}
                value={value}
                onChange={(e) => set(f.label, e.target.value)}
              />
            </div>
          );
        })}

        <div className="grid gap-2 sm:col-span-2">
          <Label htmlFor="reg-notes">Anmerkungen</Label>
          <textarea
            id="reg-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[90px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring"
          />
        </div>
      </div>

      {error ? (
        <p role="alert" className="mt-5 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <Button type="submit" disabled={submitting} className="mt-6">
        {submitting ? "Wird gesendet…" : "Jetzt anmelden"}
      </Button>
    </form>
  );
}
