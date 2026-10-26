import { Suspense } from "react";
import Loading from "@/components/layout/loading";
import AdminEventDetailPanel from "@/components/admin/events/event-detail-panel";

export const metadata = { title: "Event-Details | Admin" };

type Props = { params: Promise<{ id: string }> };

export default function AdminEventDetailPage({ params }: Props) {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Events</p>
        <h1 className="mt-1 text-2xl font-semibold">Event Detail</h1>
      </div>
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loading label="Lade Event..." animation="spinner" />
          </div>
        }
      >
        <AdminEventDetailPanel params={params} />
      </Suspense>
    </main>
  );
}
