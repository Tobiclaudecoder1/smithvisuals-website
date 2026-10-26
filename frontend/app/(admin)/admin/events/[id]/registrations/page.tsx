import Loading from "@/components/layout/loading";
import { Suspense } from "react";
import RegistrationsTable from "@/components/admin/events/registrations-table";

export const metadata = { title: "Event-Anmeldungen | Admin" };

type Props = {
  params: Promise<{ id: string }>;
};

export default async function AdminEventRegistrationsPage({ params }: Props) {
  const { id } = await params;

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Events &rsaquo; Event</p>
        <h1 className="mt-1 text-2xl font-semibold">Registrations</h1>
      </div>
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loading label="Lade Anmeldungen..." animation="spinner" />
          </div>
        }
      >
        <RegistrationsTable eventId={id} />
      </Suspense>
    </main>
  );
}
