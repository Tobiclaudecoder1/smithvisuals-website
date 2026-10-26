import CalendarView from "@/components/admin/termine/calendar-view";

export const metadata = { title: "Kalender | Admin" };

export default function AdminCalendarPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Termine
        </p>
        <h1 className="mt-1 text-2xl font-semibold">Kalender</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Monatsübersicht aller Slots und Buchungen.
        </p>
      </div>
      <CalendarView />
    </main>
  );
}
