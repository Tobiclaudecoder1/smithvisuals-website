import Loading from "@/components/layout/loading";
import MediaBrowser from "@/components/admin/media/media-browser";
import { Suspense } from "react";

export const metadata = { title: "Mediathek | Admin" };

export default function AdminMediaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Mediathek wird geladen …" animation="spinner" />
        </div>
      }
    >
      <main className="mx-auto w-full max-w-[1600px] px-6 py-8">
        <div className="mb-5">
          <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Admin</p>
          <h1 className="mt-1 text-2xl font-semibold">Mediathek</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Dateien im Bucket <code>frontend</code> hochladen, durchsuchen und verwalten.
          </p>
        </div>
        <MediaBrowser />
      </main>
    </Suspense>
  );
}
