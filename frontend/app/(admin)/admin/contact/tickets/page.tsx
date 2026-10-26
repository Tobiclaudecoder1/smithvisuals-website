import Loading from "@/components/layout/loading";
import TicketsTable from "@/components/admin/contact/tickets-table";
import { listContactRequests } from "@/lib/contact/repository";
import Link from "next/link";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "Tickets | Admin" };

export default function AdminContactTicketsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loading label="Tickets werden geladen …" animation="spinner" />
          </div>
        }
      >
        <AdminContactTicketsContent />
      </Suspense>
    </main>
  );
}

async function AdminContactTicketsContent() {
  noStore();

  // Admin-only view: the (admin) layout already enforces requireAdminAccess(),
  // so no per-user ownership filter here.
  const tickets = await listContactRequests({ limit: 200 });
  const openTickets = tickets.filter((ticket) => {
    const status = ticket.status.toLowerCase();
    return status !== "closed" && status !== "resolved";
  }).length;

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Contact</p>
          <h1 className="mt-1 text-2xl font-semibold">Offene Tickets</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Zentrale Ticketliste für den Contact-Bereich.
          </p>
        </div>
        <Link
          href="/admin/contact/forms"
          className="rounded-md border border-border px-4 py-2 text-sm"
        >
          Zu den Formularen
        </Link>
      </div>

      <section className="grid gap-4 md:grid-cols-3">
        <article className="rounded-md border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">
            Tickets (geladen)
          </p>
          <p className="mt-2 text-2xl font-semibold">{tickets.length}</p>
        </article>
        <article className="rounded-md border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Offen</p>
          <p className="mt-2 text-2xl font-semibold text-red-500">{openTickets}</p>
        </article>
        <article className="rounded-md border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Geschlossen</p>
          <p className="mt-2 text-2xl font-semibold">{Math.max(0, tickets.length - openTickets)}</p>
        </article>
      </section>

      <section className="mt-6 rounded-md border border-border bg-card p-4">
        <TicketsTable tickets={tickets} />
      </section>
    </div>
  );
}
