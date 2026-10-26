"use client";

import { cn } from "@/lib/utils";
import {
  QUIZ_MODE_SHORT_LABELS,
  REFERENCE_STANCE_LABELS,
  type ReferenceStance,
  type QuizWithQuestions,
} from "@/lib/quiz/types";
import {
  ArrowRight,
  Check,
  Minus,
  RotateCcw,
  SkipForward,
  ThumbsDown,
  ThumbsUp,
  X,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

type Props = {
  quiz: QuizWithQuestions;
  /** Optionaler CTA am Ende. */
  ctaHref?: string;
  ctaLabel?: string;
};

type Phase = "intro" | "playing" | "result";

// ── Positions-Check: Antwort-Skala ───────────────────────────────────────────
type Stance = 1 | 0 | -1; // Zustimmung / Neutral / Ablehnung
type WAnswer = { value: Stance; weight: 1 | 2 } | { skipped: true };

const ANSWER_OPTIONS: { value: Stance; label: string; icon: typeof ThumbsUp }[] = [
  { value: 1, label: "Stimme zu", icon: ThumbsUp },
  { value: 0, label: "Neutral", icon: Minus },
  { value: -1, label: "Stimme nicht zu", icon: ThumbsDown },
];

function stanceToValue(s: ReferenceStance): Stance | null {
  if (s === "agree") return 1;
  if (s === "disagree") return -1;
  return 0;
}

function valueLabel(v: Stance): string {
  return v === 1 ? "Stimme zu" : v === -1 ? "Stimme nicht zu" : "Neutral";
}

export default function QuizRunner({ quiz, ctaHref, ctaLabel }: Props) {
  const isKnowledge = quiz.mode === "knowledge";
  const isPositionsCheck = quiz.mode === "positions_check";
  const questions = quiz.questions;
  const total = questions.length;

  const [phase, setPhase] = useState<Phase>("intro");
  const [index, setIndex] = useState(0);
  // knowledge / kompass
  const [selected, setSelected] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState(0);
  // positionsCheck
  const [answers, setAnswers] = useState<(WAnswer | undefined)[]>([]);

  const current = questions[index];

  const band = useMemo(() => {
    if (!isKnowledge || total === 0) return null;
    const pct = Math.round((score / total) * 100);
    const sorted = [...quiz.result_bands].sort((a, b) => a.min_pct - b.min_pct);
    let chosen = sorted[0] ?? null;
    for (const b of sorted) if (pct >= b.min_pct) chosen = b;
    return chosen;
  }, [isKnowledge, score, total, quiz.result_bands]);

  // ── Positions-Check-Auswertung ─────────────────────────────────────────────
  const positionsCheck = useMemo(() => {
    if (!isPositionsCheck) return null;
    let achieved = 0;
    let max = 0;
    for (let i = 0; i < total; i++) {
      const a = answers[i];
      const stance = questions[i].reference_stance;
      if (!a || "skipped" in a) continue; // übersprungen → zählt nicht
      const p = stance ? stanceToValue(stance) : null;
      if (p === null || stance === "neutral") continue; // keine Position → zählt nicht
      const d = Math.abs(a.value - p); // 0,1,2
      achieved += (2 - d) * a.weight;
      max += 2 * a.weight;
    }
    const pct = max > 0 ? Math.round((achieved / max) * 100) : 0;
    const sorted = [...quiz.result_bands].sort((a, b) => a.min_pct - b.min_pct);
    let chosen = sorted[0] ?? null;
    for (const b of sorted) if (pct >= b.min_pct) chosen = b;
    return { pct, band: chosen };
  }, [isPositionsCheck, answers, questions, total, quiz.result_bands]);

  function start() {
    setPhase("playing");
    setIndex(0);
    setSelected(null);
    setRevealed(false);
    setScore(0);
    setAnswers(Array(total).fill(undefined));
  }

  // knowledge / kompass
  function choose(optIndex: number) {
    if (revealed) return;
    setSelected(optIndex);
    setRevealed(true);
    if (isKnowledge && current.options[optIndex]?.correct) {
      setScore((s) => s + 1);
    }
  }

  function next() {
    if (index + 1 >= total) {
      setPhase("result");
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setRevealed(false);
  }

  // positionsCheck
  function setAnswer(i: number, a: WAnswer | undefined) {
    setAnswers((prev) => {
      const copy = [...prev];
      copy[i] = a;
      return copy;
    });
  }
  function answerStance(value: Stance) {
    const existing = answers[index];
    const weight = existing && !("skipped" in existing) ? existing.weight : 1;
    setAnswer(index, { value, weight });
  }
  function toggleWeight() {
    const existing = answers[index];
    if (!existing || "skipped" in existing) return;
    setAnswer(index, { ...existing, weight: existing.weight === 2 ? 1 : 2 });
  }
  function skip() {
    setAnswer(index, { skipped: true });
    next();
  }

  if (total === 0) {
    return (
      <p className="text-sm text-muted-foreground">Dieses Quiz hat noch keine Fragen.</p>
    );
  }

  const modeLabel = QUIZ_MODE_SHORT_LABELS[quiz.mode] ?? "Quiz";

  // ── INTRO ────────────────────────────────────────────────────────────────
  if (phase === "intro") {
    return (
      <div className="rounded-2xl border border-border bg-card p-7">
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">
          {modeLabel}
        </p>
        <h2 className="mt-3 text-2xl font-bold text-primary">{quiz.title}</h2>
        {quiz.intro && (
          <p className="mt-3 max-w-xl leading-relaxed text-foreground/75">{quiz.intro}</p>
        )}
        <p className="mt-4 font-mono text-xs text-muted-foreground">
          {total} {isPositionsCheck ? "Thesen" : "Fragen"}
        </p>
        <button
          onClick={start}
          className="group mt-6 inline-flex items-center gap-2 rounded-md bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          Los geht&rsquo;s <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none" />
        </button>
      </div>
    );
  }

  // ── RESULT ───────────────────────────────────────────────────────────────
  if (phase === "result") {
    if (isPositionsCheck && positionsCheck) {
      const { pct, band: wband } = positionsCheck;
      return (
        <div className="rounded-2xl border border-border bg-card p-7">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            {quiz.result_intro || "Dein Ergebnis"}
          </p>
          <p className="mt-3 text-5xl font-extrabold tracking-tight text-primary">{pct}%</p>
          <p className="mt-1 text-sm font-semibold text-foreground/70">
            Übereinstimmung mit der Referenzposition
          </p>
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
          </div>
          {wband && (
            <>
              <h3 className="mt-6 text-xl font-bold text-primary">{wband.title}</h3>
              {wband.text && (
                <p className="mt-2 max-w-xl leading-relaxed text-foreground/75">{wband.text}</p>
              )}
            </>
          )}

          {/* Vergleich These für These */}
          <div className="mt-8">
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              Deine Antworten im Vergleich
            </p>
            <ul className="mt-4 space-y-3">
              {questions.map((q, i) => {
                const a = answers[i];
                const skipped = !a || "skipped" in a;
                const userVal = skipped ? null : (a as { value: Stance }).value;
                return (
                  <li key={q.id} className="rounded-xl border border-border p-4">
                    <p className="text-sm font-semibold text-primary">{q.prompt}</p>
                    <div className="mt-3 flex flex-wrap gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1 font-medium text-foreground/80">
                        Du:{" "}
                        {skipped ? "übersprungen" : valueLabel(userVal as Stance)}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 font-medium text-accent">
                        Referenz:{" "}
                        {q.reference_stance ? REFERENCE_STANCE_LABELS[q.reference_stance] : "—"}
                      </span>
                    </div>
                    {q.explanation && (
                      <p className="mt-3 text-xs leading-relaxed text-foreground/70">
                        {q.explanation}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              onClick={start}
              className="inline-flex items-center gap-2 rounded-md border border-border px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
            >
              <RotateCcw className="h-4 w-4" /> Nochmal
            </button>
            {ctaHref && (
              <Link
                href={ctaHref}
                className="group inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                {ctaLabel || "Weiter"} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none" />
              </Link>
            )}
          </div>
          <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
            Die Übereinstimmung bezieht sich nur auf die hier gezeigten Thesen und ersetzt keine
            eigene Auseinandersetzung mit den Programmen.
          </p>
        </div>
      );
    }

    const pct = Math.round((score / total) * 100);
    return (
      <div className="rounded-2xl border border-border bg-card p-7">
        {isKnowledge ? (
          <>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              {quiz.result_intro || "Dein Ergebnis"}
            </p>
            <p className="mt-3 text-4xl font-extrabold tracking-tight text-primary">
              {score} / {total}
            </p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-secondary">
              <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
            </div>
            {band && (
              <>
                <h3 className="mt-6 text-xl font-bold text-primary">{band.title}</h3>
                {band.text && (
                  <p className="mt-2 max-w-xl leading-relaxed text-foreground/75">{band.text}</p>
                )}
              </>
            )}
          </>
        ) : (
          <>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">
              {quiz.result_intro || "Geschafft"}
            </p>
            <h3 className="mt-3 text-xl font-bold text-primary">
              Du hast alle {total} Thesen durchgespielt.
            </h3>
            <p className="mt-2 max-w-xl leading-relaxed text-foreground/75">
              Danke fürs Mitmachen! Eine eigene Meinung ist der erste Schritt – am 13. September
              zählt sie.
            </p>
          </>
        )}

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <button
            onClick={start}
            className="inline-flex items-center gap-2 rounded-md border border-border px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:border-accent hover:text-accent"
          >
            <RotateCcw className="h-4 w-4" /> Nochmal
          </button>
          {ctaHref && (
            <Link
              href={ctaHref}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-5 py-2.5 text-sm font-semibold text-accent-foreground transition-opacity hover:opacity-90"
            >
              {ctaLabel || "Weiter"} <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      </div>
    );
  }

  // ── PLAYING: POSITIONS-CHECK ───────────────────────────────────────────────
  if (isPositionsCheck) {
    const a = answers[index];
    const selectedValue = a && !("skipped" in a) ? a.value : null;
    const weight = a && !("skipped" in a) ? a.weight : 1;
    const answered = a !== undefined;

    return (
      <div className="rounded-2xl border border-border bg-card p-7">
        <p className="font-mono text-xs text-muted-foreground">
          These {index + 1} / {total}
        </p>
        <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-secondary">
          <div
            className="h-full rounded-full bg-accent transition-all"
            style={{ width: `${((index + (answered ? 1 : 0)) / total) * 100}%` }}
          />
        </div>

        <h2 className="mt-6 text-xl font-bold text-primary">{current.prompt}</h2>

        <div className="mt-6 grid gap-2.5 sm:grid-cols-3">
          {ANSWER_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSel = selectedValue === opt.value;
            return (
              <button
                key={opt.value}
                onClick={() => answerStance(opt.value)}
                className={cn(
                  "flex flex-col items-center gap-2 rounded-xl border px-4 py-4 text-sm font-semibold transition-all active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
                  isSel
                    ? "border-accent bg-accent/10 text-accent"
                    : "border-border text-foreground/80 hover:-translate-y-0.5 hover:border-accent hover:bg-accent/5 hover:shadow-md motion-reduce:hover:translate-y-0",
                )}
              >
                <Icon className="h-5 w-5" />
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <label
            className={cn(
              "inline-flex cursor-pointer items-center gap-2 text-xs",
              selectedValue === null && "pointer-events-none opacity-40",
            )}
          >
            <input
              type="checkbox"
              checked={weight === 2}
              onChange={toggleWeight}
              className="h-4 w-4 accent-[var(--accent)]"
            />
            <span className="text-foreground/70">Diese These ist mir besonders wichtig (doppelt)</span>
          </label>
          <button
            onClick={skip}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <SkipForward className="h-3.5 w-3.5" /> Überspringen
          </button>
        </div>

        <button
          onClick={next}
          disabled={!answered}
          className="group mt-6 inline-flex items-center gap-2 rounded-md bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0 disabled:hover:shadow-none motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          {index + 1 >= total ? "Ergebnis ansehen" : "Weiter"}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-disabled:translate-x-0 motion-reduce:transform-none" />
        </button>
      </div>
    );
  }

  // ── PLAYING: KNOWLEDGE / KOMPASS ───────────────────────────────────────────
  return (
    <div className="rounded-2xl border border-border bg-card p-7">
      {/* Progress */}
      <div className="flex items-center justify-between">
        <p className="font-mono text-xs text-muted-foreground">
          Frage {index + 1} / {total}
        </p>
        {isKnowledge && (
          <p className="font-mono text-xs text-muted-foreground">
            {score} richtig
          </p>
        )}
      </div>
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-secondary">
        <div
          className="h-full rounded-full bg-accent transition-all"
          style={{ width: `${((index + (revealed ? 1 : 0)) / total) * 100}%` }}
        />
      </div>

      <h2 className="mt-6 text-xl font-bold text-primary">{current.prompt}</h2>

      <ul className="mt-5 space-y-2.5">
        {current.options.map((opt, i) => {
          const isSelected = selected === i;
          const showCorrect = revealed && isKnowledge && opt.correct;
          const showWrong = revealed && isKnowledge && isSelected && !opt.correct;
          return (
            <li key={i}>
              <button
                onClick={() => choose(i)}
                disabled={revealed}
                className={cn(
                  "flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm transition-all active:scale-[0.97] motion-reduce:transition-none motion-reduce:active:scale-100",
                  !revealed &&
                    "border-border hover:-translate-y-0.5 hover:border-accent hover:bg-accent/5 hover:shadow-md motion-reduce:hover:translate-y-0",
                  showCorrect && "border-emerald-500 bg-emerald-500/10",
                  showWrong && "border-destructive bg-destructive/10",
                  revealed && !showCorrect && !showWrong && "border-border opacity-60",
                  !isKnowledge && isSelected && "border-accent bg-accent/10",
                )}
              >
                <span
                  className={cn(
                    "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs",
                    showCorrect && "border-emerald-500 bg-emerald-500 text-white",
                    showWrong && "border-destructive bg-destructive text-white",
                    (!revealed || (!showCorrect && !showWrong)) && "border-muted-foreground/40",
                  )}
                >
                  {showCorrect ? (
                    <Check className="h-3 w-3" />
                  ) : showWrong ? (
                    <X className="h-3 w-3" />
                  ) : (
                    String.fromCharCode(65 + i)
                  )}
                </span>
                <span className="leading-relaxed text-foreground/90">{opt.label}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {revealed && current.explanation && (
        <div className="mt-5 rounded-lg border border-border bg-secondary/40 p-4">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.2em] text-accent">
            {isKnowledge ? "Auflösung" : "Hintergrund"}
          </p>
          <p className="mt-2 text-sm leading-relaxed text-foreground/80">{current.explanation}</p>
        </div>
      )}

      {revealed && (
        <button
          onClick={next}
          className="group mt-6 inline-flex items-center gap-2 rounded-md bg-accent px-6 py-3 text-sm font-semibold text-accent-foreground transition-all hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
        >
          {index + 1 >= total ? "Ergebnis ansehen" : "Weiter"}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none" />
        </button>
      )}
    </div>
  );
}
