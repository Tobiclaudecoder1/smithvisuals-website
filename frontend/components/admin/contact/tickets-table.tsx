"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

type TicketRow = {
  id: number;
  request_id: string;
  form_key: string;
  customer_name: string | null;
  customer_email: string | null;
  subject: string | null;
  status: string;
  last_message_at: string;
  created_at: string;
};

type TicketsTableProps = {
  tickets: TicketRow[];
};

export default function TicketsTable({ tickets }: TicketsTableProps) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  async function handleDelete(requestId: string) {
    setDeleting(requestId);
    try {
      const res = await fetch(`/api/admin/contact/requests/${requestId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        alert(data.error ?? "Fehler beim Löschen.");
      }
      router.refresh();
    } catch (error) {
      console.error("[admin/contact] delete request failed", error);
      alert("Netzwerkfehler.");
    } finally {
      setDeleting(null);
      setConfirmId(null);
    }
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[960px] text-sm">
        <thead>
          <tr className="border-b border-border text-left text-muted-foreground">
            <th className="px-3 py-2 font-medium">Ticket ID</th>
            <th className="px-3 py-2 font-medium">Form</th>
            <th className="px-3 py-2 font-medium">Kunde</th>
            <th className="px-3 py-2 font-medium">Betreff</th>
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
                <p className="text-xs text-muted-foreground">{ticket.customer_email ?? ""}</p>
              </td>
              <td className="px-3 py-2">{ticket.subject ?? "-"}</td>
              <td className="px-3 py-2">{ticket.status}</td>
              <td className="px-3 py-2 text-xs">
                {new Date(ticket.last_message_at).toLocaleString("de-DE")}
              </td>
              <td className="px-3 py-2">
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/contact/requests/${ticket.request_id}`}
                    className="underline underline-offset-4"
                  >
                    Öffnen
                  </Link>
                  {confirmId === ticket.request_id ? (
                    <span className="flex items-center gap-1">
                      <button
                        onClick={() => handleDelete(ticket.request_id)}
                        disabled={deleting === ticket.request_id}
                        className="rounded bg-red-600 px-2 py-0.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
                      >
                        {deleting === ticket.request_id ? "..." : "Ja"}
                      </button>
                      <button
                        onClick={() => setConfirmId(null)}
                        className="rounded border border-border px-2 py-0.5 text-xs hover:bg-accent"
                      >
                        Nein
                      </button>
                    </span>
                  ) : (
                    <button
                      onClick={() => setConfirmId(ticket.request_id)}
                      className="text-xs text-red-400 hover:text-red-300"
                    >
                      Löschen
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
