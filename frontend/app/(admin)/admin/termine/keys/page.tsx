import KeysManager from "@/components/admin/termine/keys-manager";

export const metadata = { title: "Codes & Keys | Admin" };

export default function AdminKeysPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Termine
        </p>
        <h1 className="mt-1 text-2xl font-semibold">Codes &amp; Keys</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Buchungsnummern generieren und Invite Keys verwalten.
        </p>
      </div>
      <KeysManager />
    </main>
  );
}
