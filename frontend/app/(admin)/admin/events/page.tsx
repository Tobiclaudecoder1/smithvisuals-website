import Loading from "@/components/layout/loading";
import { Suspense } from "react";
import EventsManager from "@/components/admin/events/events-manager";

export const metadata = { title: "Events | Admin" };

export default function AdminEventsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <Suspense
        fallback={
          <div className="flex min-h-[50vh] items-center justify-center">
            <Loading label="Lade Events..." animation="spinner" />
          </div>
        }
      >
        <EventsManager />
      </Suspense>
    </main>
  );
}
