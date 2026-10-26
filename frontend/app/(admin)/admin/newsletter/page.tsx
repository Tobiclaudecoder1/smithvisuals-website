import { notFound } from "next/navigation";
import { getModuleConfig } from "@/lib/modules/module-store";
import NewsletterPanel from "@/components/admin/newsletter/newsletter-panel";

export const metadata = { title: "Newsletter | Admin" };

export default async function AdminNewsletterPage() {
  // Modul aus -> Route existiert nicht. Kommt zusätzlich zum Admin-Guard.
  if (!(await getModuleConfig()).newsletter) notFound();

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <NewsletterPanel />
    </main>
  );
}
