"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { History, Loader2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { RevisionListRow } from "@/lib/pages/revisions";

// ---------------------------------------------------------------------------
// Versionsverlauf einer Seite. Jede Version ist der Stand VOR einem Speichern.
// „Wiederherstellen" überschreibt die aktuellen Inhalte — deshalb der
// Bestätigungsdialog (confirm wie überall sonst im Admin).
// ---------------------------------------------------------------------------

export default function RevisionsPanel({
  revisions,
  pageLabel,
  restoreAction,
}: {
  revisions: RevisionListRow[];
  pageLabel: string;
  restoreAction: (id: number) => Promise<{ error: string | null }>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  function restore(rev: RevisionListRow) {
    const when = new Date(rev.createdAt).toLocaleString("de-DE");
    const ok = confirm(
      `Version vom ${when} wiederherstellen?\n\n` +
        `Die aktuellen Inhalte der Seite „${pageLabel}" (alle Felder und alle ` +
        `Sprachen) werden dabei vollständig überschrieben. Der jetzige Stand ` +
        `wird vorher als neue Version gesichert und lässt sich genauso ` +
        `zurückholen.`,
    );
    if (!ok) return;

    setErrorMsg(null);
    startTransition(async () => {
      const result = await restoreAction(rev.id);
      if (result.error) setErrorMsg(result.error);
      else router.refresh();
    });
  }

  return (
    <div>
      <p className="flex items-center gap-2 text-sm font-semibold">
        <History className="h-4 w-4" /> Versionen
      </p>
      <p className="mt-0.5 text-xs text-muted-foreground">
        Automatischer Schnappschuss vor jedem Speichern. Es werden die letzten
        20 Versionen pro Seite aufbewahrt.
      </p>

      {errorMsg ? (
        <p className="mt-3 rounded-md bg-red-500/10 px-3 py-2 text-xs text-red-600">
          {errorMsg}
        </p>
      ) : null}

      {revisions.length === 0 ? (
        <p className="mt-4 text-xs text-muted-foreground">
          Noch keine Versionen — die erste entsteht beim nächsten Speichern.
        </p>
      ) : (
        <ul className="mt-4 space-y-1.5">
          {revisions.map((rev) => (
            <li
              key={rev.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/60 bg-card px-3 py-2 text-sm"
            >
              <span>
                {new Date(rev.createdAt).toLocaleString("de-DE")}
                <span className="ml-2 text-xs text-muted-foreground">
                  {rev.userName ?? "unbekannt"}
                </span>
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => restore(rev)}
              >
                {isPending ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                )}
                Wiederherstellen
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
