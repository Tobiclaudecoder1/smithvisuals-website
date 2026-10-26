"use client";

import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { EventWithDetails } from "@/lib/events/types";
import {
  AlertTriangle,
  ArrowLeft,
  CreditCard,
  Info,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

type PaymentStats = {
  event: EventWithDetails;
  total: number;
  paid: number;
  pending: number;
  free: number;
  refunded: number;
  revenue_cents: number;
};

export default function AdminEventsPaymentsPage() {
  const [stats, setStats] = useState<PaymentStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/events?payment=true");
      if (!res.ok) throw new Error("Fehler beim Laden");
      const events: EventWithDetails[] = await res.json();

      // Fetch payment stats per event
      const statsArr: PaymentStats[] = [];
      for (const event of events) {
        try {
          const regRes = await fetch(
            `/api/admin/events/${event.id}/registrations`,
          );
          if (regRes.ok) {
            const regs = await regRes.json();
            const total = regs.length;
            const paid = regs.filter(
              (r: { payment_status: string }) => r.payment_status === "paid",
            ).length;
            const pending = regs.filter(
              (r: { payment_status: string }) => r.payment_status === "pending",
            ).length;
            const free = regs.filter(
              (r: { payment_status: string }) => r.payment_status === "free",
            ).length;
            const refunded = regs.filter(
              (r: { payment_status: string }) => r.payment_status === "refunded",
            ).length;
            const revenue_cents = regs
              .filter(
                (r: { payment_status: string }) => r.payment_status === "paid",
              )
              .reduce(
                (sum: number, r: { payment_amount_cents: number | null }) =>
                  sum + (r.payment_amount_cents ?? 0),
                0,
              );
            statsArr.push({
              event,
              total,
              paid,
              pending,
              free,
              refunded,
              revenue_cents,
            });
          }
        } catch (error) {
          console.error("[admin/events/payments] aggregating one event failed, skipping it", error);
          // skip event on error
        }
      }

      setStats(statsArr);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Unbekannter Fehler");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // fetchData is async; deferring it into an IIFE keeps every setState after an
    // await, never a synchronous statement of the effect body.
    (async () => {
      await fetchData();
    })();
  }, [fetchData]);

  function formatCurrency(cents: number, currency = "EUR") {
    return new Intl.NumberFormat("de-DE", {
      style: "currency",
      currency,
    }).format(cents / 100);
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      {/* Header */}
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href="/admin/events"
              className="mb-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-3 w-3" />
              Zurück zu Events
            </Link>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Admin
            </p>
            <h1 className="mt-1 text-2xl font-semibold">
              <CreditCard className="mr-2 inline-block h-6 w-6" />
              Zahlungsübersicht
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Übersicht über Zahlungen für kostenpflichtige Events.
            </p>
          </div>
        </div>
      </section>

      {/* Stripe Notice */}
      <section className="mt-6 rounded-md border border-yellow-500/30 bg-yellow-500/5 p-6">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-yellow-400" />
          <div>
            <h2 className="font-semibold text-yellow-400">
              Zahlungssystem in Vorbereitung
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Die Stripe-Integration wird derzeit vorbereitet. Sobald Stripe
              konfiguriert ist, können Teilnehmer direkt bei der Anmeldung
              bezahlen. Bis dahin werden alle Events als &quot;kostenlos&quot;
              behandelt. Diese Seite zeigt bereits vorbereitete Statistiken
              für kostenpflichtige Events.
            </p>
          </div>
        </div>
      </section>

      {/* Error */}
      {error && (
        <div className="mt-4 flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-400">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {error}
          <button className="ml-auto" onClick={() => setError(null)}>
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Payment Table */}
      <section className="mt-6 rounded-md border border-border bg-card">
        {loading ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            Lade Zahlungsdaten...
          </div>
        ) : stats.length === 0 ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            Keine kostenpflichtigen Events vorhanden.
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event</TableHead>
                <TableHead>Preis</TableHead>
                <TableHead>Anmeldungen</TableHead>
                <TableHead>Bezahlt</TableHead>
                <TableHead>Ausstehend</TableHead>
                <TableHead>Erstattet</TableHead>
                <TableHead className="text-right">Umsatz</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {stats.map(({ event, total, paid, pending, refunded, revenue_cents }) => (
                <TableRow key={event.id}>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <Link
                        href={`/admin/events/${event.id}/registrations`}
                        className="font-medium hover:underline"
                      >
                        {event.name}
                      </Link>
                      <span className="text-xs text-muted-foreground">
                        {new Date(event.event_date).toLocaleDateString("de-DE")}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    {event.price_label ??
                      (event.price_cents
                        ? formatCurrency(event.price_cents, event.currency)
                        : "-")}
                  </TableCell>
                  <TableCell>{total}</TableCell>
                  <TableCell>
                    <Badge className="bg-green-500/10 text-green-400 border-green-500/30">
                      {paid}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className="bg-yellow-500/10 text-yellow-400 border-yellow-500/30">
                      {pending}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge className="bg-purple-500/10 text-purple-400 border-purple-500/30">
                      {refunded}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(revenue_cents, event.currency)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      {/* Summary */}
      {stats.length > 0 && (
        <section className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="rounded-md border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              Gesamtumsatz
            </p>
            <p className="mt-2 text-2xl font-semibold text-green-400">
              {formatCurrency(
                stats.reduce((s, x) => s + x.revenue_cents, 0),
              )}
            </p>
          </article>
          <article className="rounded-md border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              Bezahlt / Gesamt
            </p>
            <p className="mt-2 text-2xl font-semibold">
              {stats.reduce((s, x) => s + x.paid, 0)} /{" "}
              {stats.reduce((s, x) => s + x.total, 0)}
            </p>
          </article>
          <article className="rounded-md border border-border bg-card p-4">
            <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
              Ausstehend
            </p>
            <p className="mt-2 text-2xl font-semibold text-yellow-400">
              {stats.reduce((s, x) => s + x.pending, 0)}
            </p>
          </article>
        </section>
      )}
    </main>
  );
}
