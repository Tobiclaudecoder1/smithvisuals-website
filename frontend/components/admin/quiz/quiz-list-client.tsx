"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { QUIZ_MODE_LABELS, type QuizRow } from "@/lib/quiz/types";
import { cn } from "@/lib/utils";
import {
  AlertTriangle,
  ExternalLink,
  ListChecks,
  Pencil,
  Power,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type ActionResult = { error: string | null };
type Row = QuizRow & { question_count: number };

type Props = {
  quizzes: Row[];
  deleteAction: (id: string) => Promise<ActionResult>;
  toggleAction: (id: string, isPublished: boolean) => Promise<ActionResult>;
};

export default function QuizListClient({ quizzes, deleteAction, toggleAction }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  function toggle(id: string, next: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await toggleAction(id, next);
      if (res.error) setError(res.error);
      else router.refresh();
    });
  }

  function handleDelete(id: string) {
    setError(null);
    startTransition(async () => {
      const res = await deleteAction(id);
      if (res.error) setError(res.error);
      else {
        setDeleteId(null);
        router.refresh();
      }
    });
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button className="ml-auto" onClick={() => setError(null)} aria-label="Schließen">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {quizzes.length === 0 ? (
        <div className="rounded-md border border-dashed border-border bg-card/50 p-12 text-center">
          <ListChecks className="mx-auto h-10 w-10 text-muted-foreground/40" />
          <p className="mt-3 text-sm text-muted-foreground">
            Noch kein Quiz. Lege eins an – das Demo-Quiz aus
            <code className="mx-1 rounded bg-muted px-1.5 py-0.5">lib/db/seed.sql</code>
            kommt sonst mit <code className="mx-1 rounded bg-muted px-1.5 py-0.5">pnpm db:setup</code>.
          </p>
        </div>
      ) : (
        <ul className="space-y-2.5">
          {quizzes.map((q) => (
            <li
              key={q.id}
              className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-border bg-card p-4"
            >
              <div className="min-w-[180px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-foreground">{q.title}</span>
                  <Badge variant={q.is_published ? "default" : "secondary"}>
                    {q.is_published ? "Veröffentlicht" : "Entwurf"}
                  </Badge>
                  <Badge variant="outline" className="font-normal">
                    {QUIZ_MODE_LABELS[q.mode]}
                  </Badge>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-muted-foreground">
                  <span className="font-mono">/quiz/{q.slug}</span>
                  <span>· {q.question_count} Fragen</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {q.is_published && (
                  <Button asChild variant="ghost" size="sm" title="Öffentliche Seite">
                    <Link href={`/quiz/${q.slug}`} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => toggle(q.id, !q.is_published)}
                  disabled={isPending}
                  title={q.is_published ? "Auf Entwurf setzen" : "Veröffentlichen"}
                >
                  <Power className={cn("h-3.5 w-3.5", q.is_published && "text-green-500")} />
                </Button>
                <Button asChild variant="outline" size="sm">
                  <Link href={`/admin/quiz/${q.id}`}>
                    <Pencil className="mr-1 h-3.5 w-3.5" /> Bearbeiten
                  </Link>
                </Button>
                {deleteId === q.id ? (
                  <div className="flex items-center gap-1">
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleDelete(q.id)}
                      disabled={isPending}
                    >
                      Löschen
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => setDeleteId(null)}>
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => setDeleteId(q.id)}
                    disabled={isPending}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
