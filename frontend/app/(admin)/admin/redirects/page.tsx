import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import Loading from "@/components/layout/loading";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { getRedirects } from "@/lib/redirects/repository";
import { Signpost } from "lucide-react";
import { unstable_noStore as noStore } from "next/cache";
import { connection } from "next/server";
import { Suspense } from "react";
import RedirectsClient from "./redirects-client";

export const metadata = { title: "Weiterleitungen | Admin" };

export default function AdminRedirectsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <AdminPageHeader
        title="Weiterleitungen"
        description="Alte URLs auf neue umlenken — ohne Deploy. Greift bei jedem Aufruf, exakter Pfad-Match."
        icon={<Signpost className="h-5 w-5" />}
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Weiterleitungen" }]}
      />
      <Suspense
        fallback={<Loading label="Weiterleitungen werden geladen…" animation="spinner" />}
      >
        <RedirectsContent />
      </Suspense>
    </main>
  );
}

async function RedirectsContent() {
  noStore();
  await connection();
  await requireAdminAccess();

  const rows = await getRedirects();
  return <RedirectsClient rows={rows} />;
}
