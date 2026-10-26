import Loading from "@/components/layout/loading";
import { listContactForms, listContactRequests } from "@/lib/contact/repository";
import Link from "next/link";
import { unstable_noStore as noStore } from "next/cache";
import { Suspense } from "react";

export const metadata = { title: "Contact Center | Admin" };

export default function AdminContactPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Kontaktbereich wird geladen …" animation="spinner" />
        </div>
      }
    >
      <AdminContactPageContent />
    </Suspense>
  );
}

async function AdminContactPageContent() {
  noStore();

  // Admin-only view: the (admin) layout already enforces requireAdminAccess(),
  // so no per-user ownership filter here.
  const [forms, tickets] = await Promise.all([
    listContactForms(),
    listContactRequests({ limit: 10 }),
  ]);

  const activeForms = forms.filter((form) => form.is_active !== false).length;
  const generalForm = forms.find((f) => f.key === "general");
  const hasGeneralForm = Boolean(generalForm);
  const generalFormActive = generalForm?.is_active !== false;
  const openTickets = tickets.filter((ticket) => {
    const status = ticket.status.toLowerCase();
    return status !== "closed" && status !== "resolved";
  }).length;

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Admin</p>
          <h1 className="mt-1 text-2xl font-semibold">Contact Center</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Contact ist jetzt als eigener Bereich gekapselt: Templates und Tickets separat.
          </p>
        </div>
      </div>

      {(!hasGeneralForm || !generalFormActive) && (
        <section className="mb-4 rounded-md border border-amber-500/40 bg-amber-500/10 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-amber-700 dark:text-amber-300">
                {!hasGeneralForm
                  ? "Kein \"general\" Kontaktformular vorhanden"
                  : "\"general\" Kontaktformular ist deaktiviert"}
              </p>
              <p className="mt-1 text-sm text-amber-700/80 dark:text-amber-300/80">
                Die öffentliche Kontaktseite (<code>/contact</code>) nutzt standardmäßig das
                Formular mit Schlüssel <code className="rounded bg-amber-500/20 px-1 py-0.5 text-xs">general</code>.
                {!hasGeneralForm
                  ? " Erstelle ein neues Formular mit diesem Key, damit Besucher Anfragen senden können."
                  : " Aktiviere es, damit Besucher Anfragen senden können."}
              </p>
            </div>
            <Link
              href="/admin/contact/forms"
              className="shrink-0 rounded-md border border-amber-500/40 bg-amber-500/20 px-4 py-2 text-sm font-medium text-amber-800 hover:bg-amber-500/30 dark:text-amber-200"
            >
              {!hasGeneralForm ? "Formular erstellen" : "Formulare verwalten"}
            </Link>
          </div>
        </section>
      )}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-md border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Templates</p>
          <p className="mt-2 text-2xl font-semibold">{forms.length}</p>
          <p className="text-xs text-muted-foreground">{activeForms} aktiv</p>
        </article>
        <article className="rounded-md border border-border bg-card p-4">
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Recent Tickets</p>
          <p className="mt-2 text-2xl font-semibold">{tickets.length}</p>
          <p className="text-xs text-muted-foreground">letzte 10 geladen</p>
        </article>
        <Link
          href="/admin/contact/forms"
          className="rounded-md border border-border bg-card p-4 transition-colors hover:bg-accent"
        >
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Bereich</p>
          <p className="mt-2 text-lg font-semibold">Form Templates</p>
          <p className="mt-1 text-xs text-muted-foreground">Editor, Aktivierung, Feldschema</p>
        </Link>
        <Link
          href="/admin/contact/tickets"
          className="rounded-md border border-border bg-card p-4 transition-colors hover:bg-accent"
        >
          <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">Bereich</p>
          <p className="mt-2 text-lg font-semibold">Offene Tickets</p>
          <p className="mt-1 text-xs text-muted-foreground">Status, Verlauf, Antworten</p>
        </Link>
      </section>

      <section className="mt-6 rounded-md border border-border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Neueste Tickets</h2>
          <Link href="/admin/contact/tickets" className="text-sm underline underline-offset-4">
            alle anzeigen
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="px-3 py-2 font-medium">Ticket ID</th>
                <th className="px-3 py-2 font-medium">Form</th>
                <th className="px-3 py-2 font-medium">Kunde</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Letzte Aktivität</th>
                <th className="px-3 py-2 font-medium">Aktion</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id} className="border-b border-border/60">
                  <td className="px-3 py-2 font-mono text-xs">{ticket.request_id}</td>
                  <td className="px-3 py-2">{ticket.form_key}</td>
                  <td className="px-3 py-2">
                    {ticket.customer_name ?? "-"}
                    <div className="text-xs text-muted-foreground">{ticket.customer_email ?? ""}</div>
                  </td>
                  <td className="px-3 py-2">{ticket.status}</td>
                  <td className="px-3 py-2 text-xs">
                    {new Date(ticket.last_message_at).toLocaleString("de-DE")}
                  </td>
                  <td className="px-3 py-2">
                    <Link
                      href={`/admin/contact/requests/${ticket.request_id}`}
                      className="underline underline-offset-4"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-xs text-muted-foreground">Offen in der Liste: {openTickets}</p>
      </section>
    </main>
  );
}
