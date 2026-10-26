"use client";

/**
 * FormExportButton
 * Downloads the form template as a JSON file that can be re-imported.
 */

type Props = {
  formKey: string;
  formName: string;
};

export default function FormExportButton({ formKey, formName }: Props) {
  const handleExport = async () => {
    try {
      const res = await fetch(`/api/admin/contact/forms/${encodeURIComponent(formKey)}`);
      if (!res.ok) throw new Error("Fehler beim Laden");
      const json = await res.json() as { form?: Record<string, unknown> };
      const data = json.form ?? {};

      const exportData = {
        _source: "nextcms",
        _version: 1,
        title: data.name ?? formName,
        description: data.description ?? "",
        key: formKey,
        fields: data.fields ?? [],
        submitLabel: data.submit_label ?? "Anfrage senden",
        successMessage: data.success_message ?? "",
      };

      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${formKey}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      alert(e instanceof Error ? e.message : "Export fehlgeschlagen");
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleExport()}
      className="text-xs text-muted-foreground underline underline-offset-4 hover:text-foreground"
    >
      Export
    </button>
  );
}
