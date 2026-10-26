"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  REFERENCE_STANCE_LABELS,
  QUIZ_MODE_LABELS,
  type ReferenceStance,
  type QuizInput,
  type QuizMode,
  type QuizQuestionInput,
  type QuizResultBand,
  type QuizWithQuestions,
} from "@/lib/quiz/types";
import { cn } from "@/lib/utils";
import { AlertTriangle, Check, Plus, Trash2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

type SaveResult = { error: string | null; id?: string };

type Props = {
  quiz: QuizWithQuestions | null;
  onSave: (
    meta: QuizInput,
    questions: QuizQuestionInput[],
    close: boolean,
  ) => Promise<SaveResult>;
};

const selectClass =
  "h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-hidden focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/30";

type QState = {
  prompt: string;
  explanation: string;
  options: { label: string; correct: boolean }[];
  reference_stance: ReferenceStance | null;
};

type FormState = {
  title: string;
  slug: string;
  description: string;
  intro: string;
  mode: QuizMode;
  is_published: boolean;
  sort_order: number;
  result_intro: string;
  result_bands: QuizResultBand[];
  questions: QState[];
};

function initForm(quiz: QuizWithQuestions | null): FormState {
  return {
    title: quiz?.title ?? "",
    slug: quiz?.slug ?? "",
    description: quiz?.description ?? "",
    intro: quiz?.intro ?? "",
    mode: quiz?.mode ?? "knowledge",
    is_published: quiz?.is_published ?? true,
    sort_order: quiz?.sort_order ?? 0,
    result_intro: quiz?.result_intro ?? "",
    result_bands: quiz?.result_bands ?? [],
    questions:
      quiz?.questions.map((q) => ({
        prompt: q.prompt,
        explanation: q.explanation ?? "",
        options: q.options.map((o) => ({ label: o.label, correct: o.correct })),
        reference_stance: q.reference_stance ?? null,
      })) ?? [],
  };
}

export default function QuizEditor({ quiz, onSave }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [form, setForm] = useState<FormState>(() => initForm(quiz));
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const isNew = !quiz;
  const isKnowledge = form.mode === "knowledge";
  const isPositionsCheck = form.mode === "positions_check";

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((p) => ({ ...p, [key]: value }));
    setSaved(false);
  }

  // ---- questions ----
  function addQuestion() {
    set("questions", [
      ...form.questions,
      { prompt: "", explanation: "", options: [{ label: "", correct: false }], reference_stance: null },
    ]);
  }
  function updateQuestion(i: number, patch: Partial<QState>) {
    set(
      "questions",
      form.questions.map((q, j) => (j === i ? { ...q, ...patch } : q)),
    );
  }
  function removeQuestion(i: number) {
    set("questions", form.questions.filter((_, j) => j !== i));
  }
  function addOption(qi: number) {
    updateQuestion(qi, {
      options: [...form.questions[qi].options, { label: "", correct: false }],
    });
  }
  function updateOption(qi: number, oi: number, patch: Partial<{ label: string; correct: boolean }>) {
    const opts = form.questions[qi].options.map((o, j) => (j === oi ? { ...o, ...patch } : o));
    updateQuestion(qi, { options: opts });
  }
  function removeOption(qi: number, oi: number) {
    updateQuestion(qi, { options: form.questions[qi].options.filter((_, j) => j !== oi) });
  }

  // ---- result bands ----
  function addBand() {
    set("result_bands", [...form.result_bands, { min_pct: 0, title: "", text: "" }]);
  }
  function updateBand(i: number, patch: Partial<QuizResultBand>) {
    set(
      "result_bands",
      form.result_bands.map((b, j) => (j === i ? { ...b, ...patch } : b)),
    );
  }
  function removeBand(i: number) {
    set("result_bands", form.result_bands.filter((_, j) => j !== i));
  }

  function submit(close: boolean) {
    if (!form.title.trim()) {
      setError("Bitte einen Titel angeben.");
      return;
    }
    const meta: QuizInput = {
      title: form.title,
      slug: form.slug || undefined,
      description: form.description,
      intro: form.intro,
      mode: form.mode,
      is_published: form.is_published,
      sort_order: form.sort_order,
      result_intro: form.result_intro,
      result_bands: form.result_bands.filter((b) => b.title.trim() || b.text.trim()),
    };
    const questions: QuizQuestionInput[] = form.questions
      .filter((q) => q.prompt.trim())
      .map((q) => ({
        prompt: q.prompt,
        explanation: q.explanation,
        options: isPositionsCheck ? [] : q.options.filter((o) => o.label.trim()),
        reference_stance: isPositionsCheck ? q.reference_stance : null,
      }));
    setError(null);
    startTransition(async () => {
      const res = await onSave(meta, questions, close);
      if (res?.error) setError(res.error);
      else {
        setSaved(true);
        if (isNew && res?.id) router.push(`/admin/quiz/${res.id}`);
        else router.refresh();
      }
    });
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
          <button className="ml-auto" onClick={() => setError(null)} aria-label="Schließen">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Meta */}
      <Section title="Quiz">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Titel *">
            <Input value={form.title} onChange={(e) => set("title", e.target.value)} required />
          </Field>
          <Field label="Slug (URL)" hint="leer = automatisch">
            <Input
              value={form.slug}
              onChange={(e) => set("slug", e.target.value)}
              placeholder="z. B. basiswissen"
            />
          </Field>
          <Field label="Modus">
            <select
              value={form.mode}
              onChange={(e) => set("mode", e.target.value as QuizMode)}
              className={selectClass}
            >
              {(Object.keys(QUIZ_MODE_LABELS) as QuizMode[]).map((m) => (
                <option key={m} value={m}>
                  {QUIZ_MODE_LABELS[m]}
                </option>
              ))}
            </select>
          </Field>
          <div className="flex items-end gap-3 pb-1">
            <Switch
              checked={form.is_published}
              onCheckedChange={(v) => set("is_published", v)}
              id="quiz-published"
            />
            <Label htmlFor="quiz-published" className="text-sm">
              Veröffentlicht
            </Label>
          </div>
          <Field label="Kurzbeschreibung" className="sm:col-span-2">
            <Input value={form.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <Field label="Intro (vor dem Start)" className="sm:col-span-2">
            <Textarea value={form.intro} onChange={(e) => set("intro", e.target.value)} rows={2} />
          </Field>
        </div>
        {isPositionsCheck && (
          <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-700 dark:text-amber-400">
            Positions-Check-Modus: Pro These wird unten die <strong>Referenzposition</strong> hinterlegt; der
            Runner rechnet daraus die prozentuale Übereinstimmung. Antwort-Skala
            (Stimme zu / Neutral / Stimme nicht zu) ist fest, eigene Antworten entfallen.
          </p>
        )}
        {form.mode === "kompass" && (
          <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs leading-relaxed text-amber-700 dark:text-amber-400">
            Kompass-Modus: Thesen werden ohne Wertung gezeigt (kein Score). „Richtig&ldquo;-Häkchen
            werden ignoriert. <strong>Keine erfundenen Aussagen</strong> – nur belegte oder redaktionell
            freigegebene Inhalte.
          </p>
        )}
      </Section>

      {/* Result bands (knowledge + positions_check) */}
      {(isKnowledge || isPositionsCheck) && (
        <Section
          title="Ergebnis-Stufen"
          action={
            <Button type="button" variant="outline" size="sm" onClick={addBand}>
              <Plus className="mr-1 h-3.5 w-3.5" /> Stufe
            </Button>
          }
        >
          <Field label="Ergebnis-Überschrift">
            <Input
              value={form.result_intro}
              onChange={(e) => set("result_intro", e.target.value)}
              placeholder="z. B. Dein Ergebnis"
            />
          </Field>
          {form.result_bands.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              Optional: Stufen je erreichtem Prozentwert (z. B. ab 0 %, 50 %, 80 %).
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {form.result_bands.map((b, i) => (
                <div key={i} className="flex gap-2 rounded-lg border border-border p-3">
                  <div className="w-20 shrink-0">
                    <Label className="text-[10px] text-muted-foreground">ab %</Label>
                    <Input
                      type="number"
                      value={b.min_pct}
                      onChange={(e) =>
                        updateBand(i, { min_pct: parseInt(e.target.value, 10) || 0 })
                      }
                    />
                  </div>
                  <div className="flex-1 space-y-2">
                    <Input
                      value={b.title}
                      onChange={(e) => updateBand(i, { title: e.target.value })}
                      placeholder="Titel der Stufe"
                    />
                    <Textarea
                      value={b.text}
                      onChange={(e) => updateBand(i, { text: e.target.value })}
                      rows={2}
                      placeholder="Text"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => removeBand(i)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Section>
      )}

      {/* Questions */}
      <Section
        title={`Fragen (${form.questions.length})`}
        action={
          <Button type="button" variant="outline" size="sm" onClick={addQuestion}>
            <Plus className="mr-1 h-3.5 w-3.5" /> Frage
          </Button>
        }
      >
        {form.questions.length === 0 ? (
          <p className="text-sm text-muted-foreground">Noch keine Fragen.</p>
        ) : (
          <div className="space-y-4">
            {form.questions.map((q, qi) => (
              <div key={qi} className="rounded-md border border-border p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-muted-foreground">Frage {qi + 1}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => removeQuestion(qi)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <div className="mt-2 space-y-3">
                  <Input
                    value={q.prompt}
                    onChange={(e) => updateQuestion(qi, { prompt: e.target.value })}
                    placeholder="Fragetext"
                  />
                  {isPositionsCheck && (
                    <Field label="Referenzposition zur These">
                      <select
                        value={q.reference_stance ?? ""}
                        onChange={(e) =>
                          updateQuestion(qi, {
                            reference_stance: (e.target.value || null) as ReferenceStance | null,
                          })
                        }
                        className={selectClass}
                      >
                        <option value="">— keine (zählt nicht) —</option>
                        {(Object.keys(REFERENCE_STANCE_LABELS) as ReferenceStance[]).map((s) => (
                          <option key={s} value={s}>
                            {REFERENCE_STANCE_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </Field>
                  )}
                  {!isPositionsCheck && (
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">
                      Antworten {isKnowledge && "(richtige ankreuzen)"}
                    </Label>
                    {q.options.map((o, oi) => (
                      <div key={oi} className="flex items-center gap-2">
                        {isKnowledge && (
                          <Checkbox
                            checked={o.correct}
                            onCheckedChange={(v) =>
                              updateOption(qi, oi, { correct: v === true })
                            }
                            aria-label="Richtige Antwort"
                          />
                        )}
                        <Input
                          value={o.label}
                          onChange={(e) => updateOption(qi, oi, { label: e.target.value })}
                          placeholder={`Antwort ${String.fromCharCode(65 + oi)}`}
                          className={cn(isKnowledge && o.correct && "border-emerald-500")}
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => removeOption(qi, oi)}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => addOption(qi)}
                    >
                      <Plus className="mr-1 h-3.5 w-3.5" /> Antwort
                    </Button>
                  </div>
                  )}
                  <Field
                    label={
                      isKnowledge
                        ? "Auflösung / Erklärung"
                        : isPositionsCheck
                          ? "Hintergrund / Quelle"
                          : "Hintergrund"
                    }
                  >
                    <Textarea
                      value={q.explanation}
                      onChange={(e) => updateQuestion(qi, { explanation: e.target.value })}
                      rows={2}
                    />
                  </Field>
                </div>
              </div>
            ))}
          </div>
        )}
      </Section>

      {/* Actions */}
      <div className="sticky bottom-4 flex items-center gap-2 rounded-md border border-border bg-card/95 p-3 shadow-sm backdrop-blur">
        <Button onClick={() => submit(false)} disabled={isPending}>
          {isPending ? "Speichern…" : "Speichern"}
        </Button>
        <Button variant="outline" onClick={() => submit(true)} disabled={isPending}>
          Speichern & schließen
        </Button>
        {saved && (
          <span className="inline-flex items-center gap-1 text-sm text-green-600 dark:text-green-400">
            <Check className="h-4 w-4" /> Gespeichert
          </span>
        )}
        <Button
          variant="ghost"
          className="ml-auto"
          onClick={() => router.push("/admin/quiz")}
          disabled={isPending}
        >
          Zurück
        </Button>
      </div>
    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-md border border-border bg-card p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label className="text-xs text-muted-foreground">
        {label}
        {hint && <span className="ml-1 font-normal text-muted-foreground/70">· {hint}</span>}
      </Label>
      {children}
    </div>
  );
}
