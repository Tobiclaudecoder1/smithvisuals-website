import SlotsManager from "@/components/admin/termine/slots-manager";

export const metadata = { title: "Slots | Admin" };

export default function AdminSlotsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Termine
        </p>
        <h1 className="mt-1 text-2xl font-semibold">Slots</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Zeitslots für Services verwalten und im Bulk erstellen.
        </p>
      </div>
      <SlotsManager />
    </main>
  );
}
