import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/admin/require-admin";
import { listContactRequests } from "@/lib/contact/repository";
import { ticketClaimEmail } from "@/lib/contact/utils";

export async function GET(_request: Request) {
  const sessionUser = await getCurrentUser();
  const userId = sessionUser?.id ?? null;

  if (!userId) {
    return NextResponse.json(
      { error: "Not authenticated. Please log in to view your tickets." },
      { status: 401 },
    );
  }

  // Ownership by user_id, plus guest tickets claimed by a *verified* address
  // only — see ticketClaimEmail(). That is the dropped contact_requests_owner_read
  // RLS policy, now enforced in the query itself.
  const tickets = await listContactRequests({
    limit: 100,
    ownedBy: { userId, email: ticketClaimEmail(sessionUser) },
  });

  return NextResponse.json({
    ok: true,
    mode: "user",
    data: tickets.map((ticket) => ({
      request_id: ticket.request_id,
      subject: ticket.subject,
      status: ticket.status,
      form_key: ticket.form_key,
      customer_email: ticket.customer_email,
      created_at: ticket.created_at,
      last_message_at: ticket.last_message_at,
    })),
  });
}
