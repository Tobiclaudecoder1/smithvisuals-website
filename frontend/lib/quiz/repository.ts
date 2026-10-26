import { unstable_cache, revalidateTag } from "next/cache";
import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { quizzes, quizQuestions } from "@/lib/db/schema";
import { toCols, toRow } from "@/lib/db/rows";
import { slugify } from "@/lib/utils/slugify";
import type {
  ReferenceStance,
  QuizInput,
  QuizOption,
  QuizQuestionInput,
  QuizQuestionRow,
  QuizResultBand,
  QuizRow,
  QuizWithQuestions,
} from "./types";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Public quiz read is cached under this tag; every write invalidates it so admin
// edits show up immediately. `revalidate` is only a staleness backstop.
const QUIZ_TAG = "quiz";

// revalidateTag throws outside a request/render context (e.g. the CLI seeders
// run via tsx). Cache-busting is only a best-effort backstop there, so swallow
// the "static generation store missing" case instead of aborting the caller.
function safeRevalidate() {
  try {
    revalidateTag(QUIZ_TAG, "max");
  } catch {
    // no request context (seed script) — nothing to revalidate
  }
}

function normStance(value: unknown): ReferenceStance | null {
  return value === "agree" || value === "disagree" || value === "neutral" ? value : null;
}

function normOptions(value: unknown): QuizOption[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((o) => {
      const obj = (o ?? {}) as Record<string, unknown>;
      return {
        label: typeof obj.label === "string" ? obj.label : "",
        correct: obj.correct === true,
      };
    })
    .filter((o) => o.label.trim());
}

function normBands(value: unknown): QuizResultBand[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((b) => {
      const obj = (b ?? {}) as Record<string, unknown>;
      return {
        min_pct: typeof obj.min_pct === "number" ? obj.min_pct : 0,
        title: typeof obj.title === "string" ? obj.title : "",
        text: typeof obj.text === "string" ? obj.text : "",
      };
    })
    .sort((a, b) => a.min_pct - b.min_pct);
}

function normQuiz(raw: Record<string, unknown>): QuizRow {
  const row = toRow<QuizRow>(raw);
  return { ...row, result_bands: normBands(row.result_bands) };
}

function normQuestion(raw: Record<string, unknown>): QuizQuestionRow {
  const row = toRow<QuizQuestionRow>(raw);
  return {
    ...row,
    options: normOptions(row.options),
    reference_stance: normStance(row.reference_stance),
  };
}

// --------------- Read ---------------

export async function getPublishedQuizBySlug(slug: string): Promise<QuizWithQuestions | null> {
  const getCached = unstable_cache(
    async (s: string): Promise<QuizWithQuestions | null> => {
      // Publication filter is the app-level replacement for the old
      // quizzes_public_read RLS policy (`is_published = true`).
      const [quiz] = await db
        .select()
        .from(quizzes)
        .where(and(eq(quizzes.slug, s), eq(quizzes.isPublished, true)))
        .limit(1);
      if (!quiz) return null;

      const questions = await db
        .select()
        .from(quizQuestions)
        .where(eq(quizQuestions.quizId, quiz.id))
        .orderBy(asc(quizQuestions.sortOrder));

      return {
        ...normQuiz(quiz),
        questions: questions.map(normQuestion),
      };
    },
    ["quiz-by-slug"],
    { tags: [QUIZ_TAG], revalidate: 300 },
  );
  return getCached(slug);
}

/** Public listing. `is_published = true` is the app-level replacement for the
 *  old quizzes_public_read RLS policy — do not relax it. */
export async function getPublishedQuizzes(): Promise<QuizRow[]> {
  const getCached = unstable_cache(
    async (): Promise<QuizRow[]> => {
      const rows = await db
        .select()
        .from(quizzes)
        .where(eq(quizzes.isPublished, true))
        .orderBy(asc(quizzes.sortOrder), asc(quizzes.title));
      return rows.map(normQuiz);
    },
    ["published-quizzes"],
    { tags: [QUIZ_TAG], revalidate: 300 },
  );
  return getCached();
}

export async function getAllQuizzes(): Promise<(QuizRow & { question_count: number })[]> {
  const [quizRows, questionRows] = await Promise.all([
    db.select().from(quizzes).orderBy(asc(quizzes.sortOrder)),
    db.select({ quizId: quizQuestions.quizId }).from(quizQuestions),
  ]);
  const counts = new Map<string, number>();
  for (const r of questionRows) {
    counts.set(r.quizId, (counts.get(r.quizId) ?? 0) + 1);
  }
  return quizRows.map((q) => ({
    ...normQuiz(q),
    question_count: counts.get(q.id) ?? 0,
  }));
}

export async function getQuizWithQuestionsById(id: string): Promise<QuizWithQuestions | null> {
  const [quiz] = await db.select().from(quizzes).where(eq(quizzes.id, id)).limit(1);
  if (!quiz) return null;
  const questions = await db
    .select()
    .from(quizQuestions)
    .where(eq(quizQuestions.quizId, id))
    .orderBy(asc(quizQuestions.sortOrder));
  return {
    ...normQuiz(quiz),
    questions: questions.map(normQuestion),
  };
}

// --------------- Slug ---------------

async function ensureUniqueSlug(desired: string, exceptId?: string): Promise<string> {
  let base = desired && SLUG_RE.test(desired) ? desired : slugify(desired);
  if (!base) base = "quiz";
  let candidate = base;
  let i = 2;
  while (true) {
    const hit = await db
      .select({ id: quizzes.id })
      .from(quizzes)
      .where(
        and(eq(quizzes.slug, candidate), exceptId ? ne(quizzes.id, exceptId) : undefined),
      )
      .limit(1);
    if (hit.length === 0) return candidate;
    candidate = `${base}-${i++}`;
    if (i > 50) return `${base}-${Date.now().toString(36)}`;
  }
}

// --------------- Write: quiz meta ---------------

function buildQuizPatch(input: QuizInput): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  const t = (v: string | null | undefined) =>
    v === undefined ? undefined : v === null ? null : v.trim() || null;
  if (input.title !== undefined) patch.title = input.title.trim();
  if (input.description !== undefined) patch.description = t(input.description);
  if (input.intro !== undefined) patch.intro = t(input.intro);
  if (input.mode !== undefined) patch.mode = input.mode;
  if (input.is_published !== undefined) patch.is_published = input.is_published;
  if (input.sort_order !== undefined) patch.sort_order = input.sort_order;
  if (input.result_intro !== undefined) patch.result_intro = t(input.result_intro);
  if (input.result_bands !== undefined) patch.result_bands = normBands(input.result_bands);
  return patch;
}

export async function createQuiz(input: QuizInput): Promise<QuizRow> {
  const title = input.title?.trim();
  if (!title) throw new Error("Titel ist erforderlich.");
  const slug = await ensureUniqueSlug(input.slug?.trim() || title);
  const [row] = await db
    .insert(quizzes)
    .values({
      ...toCols(quizzes, buildQuizPatch(input)),
      slug,
      title,
    } as typeof quizzes.$inferInsert)
    .returning();
  safeRevalidate();
  return normQuiz(row);
}

export async function updateQuiz(id: string, input: QuizInput): Promise<QuizRow> {
  const patch = buildQuizPatch(input);
  if (input.slug !== undefined) patch.slug = await ensureUniqueSlug(input.slug.trim(), id);
  const cols = toCols(quizzes, patch);
  // drizzle rejects an empty `.set()`; an empty patch was a no-op read before.
  if (Object.keys(cols).length === 0) {
    const [row] = await db.select().from(quizzes).where(eq(quizzes.id, id)).limit(1);
    if (!row) throw new Error(`Quiz ${id} not found`);
    return normQuiz(row);
  }
  const [row] = await db.update(quizzes).set(cols).where(eq(quizzes.id, id)).returning();
  if (!row) throw new Error(`Quiz ${id} not found`);
  safeRevalidate();
  return normQuiz(row);
}

export async function deleteQuiz(id: string): Promise<void> {
  await db.delete(quizzes).where(eq(quizzes.id, id));
  safeRevalidate();
}

// --------------- Write: questions (replace-all) ---------------

/** Ersetzt alle Fragen eines Quiz durch die übergebene Liste (in Reihenfolge). */
export async function replaceQuizQuestions(
  quizId: string,
  questions: QuizQuestionInput[],
): Promise<void> {
  await db.delete(quizQuestions).where(eq(quizQuestions.quizId, quizId));
  safeRevalidate();

  const rows = questions
    .filter((q) => q.prompt.trim())
    .map((q, i) => ({
      quizId,
      sortOrder: i,
      prompt: q.prompt.trim(),
      explanation: q.explanation?.trim() || null,
      options: normOptions(q.options),
      referenceStance: normStance(q.reference_stance),
    }));
  if (rows.length === 0) return;
  await db.insert(quizQuestions).values(rows);
}
