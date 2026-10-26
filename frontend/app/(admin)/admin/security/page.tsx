import { SecurityPanel } from "@/components/admin/security/security-panel";

export const metadata = { title: "Sicherheit | Admin" };

export default function SecurityPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <SecurityPanel />
    </main>
  );
}
