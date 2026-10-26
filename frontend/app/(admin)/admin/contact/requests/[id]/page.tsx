import ContactRequestAdminPanel from "@/components/admin/contact/contact-request-admin-panel";
import Loading from "@/components/layout/loading";
import {
  getContactRequestByPublicId,
  listMessagesByRequestRowId,
} from "@/lib/contact/repository";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export const metadata = { title: "Kontaktanfrage | Admin" };

type AdminContactRequestDetailsPageProps = {
  params: Promise<{ id: string }>;
};

export default function AdminContactRequestDetailsPage(
  props: AdminContactRequestDetailsPageProps,
) {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Contact &rsaquo; Requests</p>
        <h1 className="mt-1 text-2xl font-semibold">Request Detail</h1>
      </div>
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loading label="Anfrage wird geladen …" animation="spinner" />
          </div>
        }
      >
        <AdminContactRequestDetailsPageContent {...props} />
      </Suspense>
    </main>
  );
}

async function AdminContactRequestDetailsPageContent({
  params,
}: AdminContactRequestDetailsPageProps) {
  noStore();

  const { id } = await params;
  const requestId = id.trim().toLowerCase();

  const request = await getContactRequestByPublicId(requestId);
  if (!request) {
    notFound();
  }

  const messages = await listMessagesByRequestRowId(request.id, true);

  return <ContactRequestAdminPanel request={request} messages={messages} />;
}
