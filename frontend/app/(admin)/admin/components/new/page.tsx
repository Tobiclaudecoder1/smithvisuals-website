import ComponentEditor from "@/components/pagebuilder/editor/component-editor";

export const metadata = { title: "Neue Komponente | Admin" };

export default function AdminComponentNewPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Komponenten</p>
        <h1 className="mt-1 text-2xl font-semibold">Neue Komponente</h1>
      </div>
      <ComponentEditor
      isCreate
      initialKey=""
      initialName=""
      initialHtml="<section>\n  <h2>Neue Komponente</h2>\n  <p>Bearbeite mich im Komponenten-Editor.</p>\n</section>"
      initialDefaultProps={{}}
    />
    </main>
  );
}
