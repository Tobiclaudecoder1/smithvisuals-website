"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Loader2, Plus, Trash2 } from "lucide-react";
import type { AvailableComponent } from "@/lib/admin/builder-section-actions";

// ---------------------------------------------------------------------------
// „Builder-Sektionen" in einer Code-Seite verwalten: Komponente auswählen und
// als neue Sektion einfügen bzw. vorhandene entfernen. Position/Sichtbarkeit
// steuert danach das normale Abschnitte-Panel; Inhalte der Sektion pflegt der
// Inhalte-Tab (Komponenten-Gruppe) oder der Live-Editor.
// ---------------------------------------------------------------------------

type BuilderSectionRow = { sectionId: number; componentKey: string; key: string };

export default function BuilderSectionManager({
  sections,
  components,
  addAction,
  removeAction,
}: {
  sections: BuilderSectionRow[];
  components: AvailableComponent[];
  addAction: (componentKey: string) => Promise<{ error: string | null }>;
  removeAction: (sectionId: number) => Promise<{ error: string | null }>;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState("");
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function run(fn: () => Promise<{ error: string | null }>) {
    setErrorMsg(null);
    startTransition(async () => {
      const r = await fn();
      if (r.error) setErrorMsg(r.error);
      else router.refresh();
    });
  }

  return (
    <div>
      <p className="text-sm font-semibold">Builder-Sektionen</p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Zusätzliche Page-Builder-Komponenten in diese Seite einfügen. Neue
        Sektionen erscheinen zunächst am Seitenende — Position oben per Drag
        &amp; Drop ändern. Inhalte: Tab „Inhalte“ (Gruppe der Komponente) oder
        Live-Editor.
      </p>

      {sections.length > 0 ? (
        <ul className="mt-3 space-y-1.5">
          {sections.map((s) => (
            <li
              key={s.sectionId}
              className="flex items-center justify-between rounded-lg border border-border/60 bg-card px-3 py-2 text-sm"
            >
              <span>
                {s.componentKey}
                <code className="ml-2 text-[11px] text-muted-foreground">{s.key}</code>
              </span>
              <button
                type="button"
                title="Sektion entfernen"
                disabled={isPending}
                onClick={() => run(() => removeAction(s.sectionId))}
                className="rounded-md p-1.5 text-muted-foreground hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-xs text-muted-foreground">
          Noch keine Builder-Sektionen eingefügt.
        </p>
      )}

      <div className="mt-3 flex items-center gap-2">
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="h-9 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm"
        >
          <option value="">Komponente wählen…</option>
          {components.map((c) => (
            <option key={c.key} value={c.key}>
              {c.name} ({c.key})
            </option>
          ))}
        </select>
        <Button
          size="sm"
          disabled={!selected || isPending}
          onClick={() => run(() => addAction(selected))}
        >
          {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
          Einfügen
        </Button>
      </div>

      {errorMsg ? <p className="mt-2 text-xs text-destructive">{errorMsg}</p> : null}
    </div>
  );
}
