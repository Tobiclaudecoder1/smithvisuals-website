import ContactTemplateEditor from "@/components/admin/contact/contact-template-editor";

export const metadata = { title: "Neue Formular-Vorlage | Admin" };

export default function AdminContactFormNewPage() {
  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="mb-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Contact &rsaquo; Forms</p>
        <h1 className="mt-1 text-2xl font-semibold">Neue Formular-Vorlage</h1>
      </div>
      <ContactTemplateEditor
      isCreate
      initialKey=""
      initialName=""
      initialDescription=""
      initialSubmitLabel="Anfrage senden"
      initialSuccessMessage="Danke! Deine Anfrage wurde erfolgreich übermittelt."
      initialFieldsJson={`[\n  {\n    "key": "name",\n    "label": "Name",\n    "type": "text",\n    "required": true\n  },\n  {\n    "key": "email",\n    "label": "E-Mail",\n    "type": "email",\n    "required": true\n  },\n  {\n    "key": "message",\n    "label": "Nachricht",\n    "type": "textarea",\n    "required": true\n  }\n]`}
      initialSortOrder={100}
      initialIsActive
    />
    </main>
  );
}
