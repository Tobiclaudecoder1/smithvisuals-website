import BookingsTable from "@/components/admin/termine/bookings-table";

export const metadata = { title: "Buchungen | Admin" };

export default function AdminBookingsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Termine
        </p>
        <h1 className="mt-1 text-2xl font-semibold">Buchungen</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Alle Buchungen filtern und verwalten.
        </p>
      </div>
      <BookingsTable />
    </main>
  );
}
