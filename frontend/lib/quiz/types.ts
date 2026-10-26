// Quiz-Engine — Typen. Tabellen: public.quizzes, public.quiz_questions.
//
// `quizzes.mode` ist eine freie text-Spalte ohne CHECK-Constraint — die drei
// gültigen Werte stehen ausschließlich hier. Wer einen Modus ergänzt, trägt ihn
// in `QuizMode` und in beide Label-Maps ein; die DB hält nichts davon ab, einen
// vierten Wert zu speichern, der dann nirgends gerendert wird.

export type QuizMode = "knowledge" | "kompass" | "positions_check";

/** Kurzform — Badges, Listen, Runner-Kopfzeile. */
export const QUIZ_MODE_SHORT_LABELS: Record<QuizMode, string> = {
  knowledge: "Wissensquiz",
  kompass: "Kompass",
  positions_check: "Positions-Check",
};

/** Langform mit Erklärung — Auswahlfeld im Admin-Editor. */
export const QUIZ_MODE_LABELS: Record<QuizMode, string> = {
  knowledge: "Wissensquiz (mit Auflösung)",
  kompass: "Kompass (Thesen, ohne Wertung)",
  positions_check: "Positions-Check (Thesen, % Übereinstimmung mit einer Referenzposition)",
};

export type QuizOption = { label: string; correct: boolean };

/** Positions-Check: hinterlegte Referenzposition zu einer These. */
export type ReferenceStance = "agree" | "disagree" | "neutral";

export const REFERENCE_STANCE_LABELS: Record<ReferenceStance, string> = {
  agree: "Stimme zu",
  neutral: "Neutral",
  disagree: "Stimme nicht zu",
};

export type QuizResultBand = { min_pct: number; title: string; text: string };

export type QuizQuestionRow = {
  id: string;
  created_at: string;
  updated_at: string;
  quiz_id: string;
  sort_order: number;
  prompt: string;
  explanation: string | null;
  options: QuizOption[];
  /** Nur Positions-Check: hinterlegte Referenzposition zur These (sonst null). */
  reference_stance: ReferenceStance | null;
};

export type QuizRow = {
  id: string;
  created_at: string;
  updated_at: string;
  slug: string;
  title: string;
  description: string | null;
  intro: string | null;
  mode: QuizMode;
  is_published: boolean;
  sort_order: number;
  result_intro: string | null;
  result_bands: QuizResultBand[];
};

export type QuizWithQuestions = QuizRow & { questions: QuizQuestionRow[] };

/** Quiz-Metadaten beim Anlegen/Bearbeiten. */
export type QuizInput = {
  title?: string;
  slug?: string;
  description?: string | null;
  intro?: string | null;
  mode?: QuizMode;
  is_published?: boolean;
  sort_order?: number;
  result_intro?: string | null;
  result_bands?: QuizResultBand[];
};

/** Eine Frage beim Speichern (id optional = neu). */
export type QuizQuestionInput = {
  id?: string;
  prompt: string;
  explanation?: string | null;
  options: QuizOption[];
  /** Nur Positions-Check: hinterlegte Referenzposition zur These. */
  reference_stance?: ReferenceStance | null;
};
