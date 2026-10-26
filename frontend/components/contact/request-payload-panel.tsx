import { cn } from "@/lib/utils";

type RequestPayloadPanelProps = {
  payload: Record<string, unknown> | null | undefined;
  title?: string;
  className?: string;
};

function formatKey(key: string) {
  return key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function renderValue(value: unknown) {
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return <p className="whitespace-pre-wrap wrap-break-word text-sm">{String(value)}</p>;
  }

  if (value === null || value === undefined) {
    return <p className="text-sm text-muted-foreground">-</p>;
  }

  return (
    <pre className="overflow-x-auto rounded border border-border/70 bg-background px-2 py-1 text-[11px]">
      <code>{JSON.stringify(value, null, 2)}</code>
    </pre>
  );
}

export default function RequestPayloadPanel({
  payload,
  title = "Form Payload",
  className,
}: RequestPayloadPanelProps) {
  const normalizedPayload = payload && typeof payload === "object" ? payload : {};
  const entries = Object.entries(normalizedPayload).filter(([, value]) => value !== undefined);

  return (
    <section className={cn("rounded-2xl border border-border bg-card p-5", className)}>
      <h2 className="text-lg font-semibold">{title}</h2>

      {entries.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Keine Form-Payload vorhanden.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {entries.map(([key, value]) => (
            <div key={key} className="rounded-md border border-border/70 bg-background/30 px-3 py-2">
              <p className="mb-1 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
                {formatKey(key)}
              </p>
              {renderValue(value)}
            </div>
          ))}
        </div>
      )}

      <details className="mt-3 rounded-md border border-border/70 bg-background/20 px-3 py-2">
        <summary className="cursor-pointer text-xs text-muted-foreground">Raw JSON</summary>
        <pre className="mt-2 overflow-x-auto rounded border border-border/70 bg-background px-2 py-1 text-[11px]">
          <code>{JSON.stringify(normalizedPayload, null, 2)}</code>
        </pre>
      </details>
    </section>
  );
}
