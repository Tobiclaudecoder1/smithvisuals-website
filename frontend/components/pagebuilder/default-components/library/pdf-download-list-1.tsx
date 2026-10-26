export type PdfDocument = {
  id: string;
  name?: string;
  description?: string;
  fileUrl?: string;
  type?: string;
};

export type PdfDownloadList1Props = {
  title?: string;
  documents?: PdfDocument[];
};

export default function PdfDownloadList1({
  title,
  documents,
}: PdfDownloadList1Props) {
  if (!Array.isArray(documents) || documents.length === 0) {
    return null;
  }

  return (
    <section className="px-4 py-14 md:py-20">
      <div className="mx-auto w-full max-w-6xl space-y-4">
        {title ? (
          <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
            {title}
          </h2>
        ) : null}
        <ul className="divide-y divide-border rounded-xl border border-border">
          {documents.map((doc) => (
            <li
              key={doc.id}
              className="flex items-center gap-4 px-5 py-4"
            >
              {doc.type ? (
                <span className="shrink-0 rounded px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.12em] text-amber-700 ring-1 ring-amber-500/40 bg-amber-500/10">
                  {doc.type}
                </span>
              ) : null}
              <div className="min-w-0 flex-1">
                {doc.name ? (
                  <p className="truncate font-semibold text-foreground">
                    {doc.name}
                  </p>
                ) : null}
                {doc.description ? (
                  <p className="mt-0.5 truncate text-sm text-muted-foreground">
                    {doc.description}
                  </p>
                ) : null}
              </div>
              {doc.fileUrl ? (
                <a
                  href={doc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 rounded-md border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                >
                  Herunterladen
                </a>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
