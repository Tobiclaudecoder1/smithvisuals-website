import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import QuizEditor from "@/components/admin/quiz/quiz-editor";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import {
  createQuiz,
  getQuizWithQuestionsById,
  replaceQuizQuestions,
  updateQuiz,
} from "@/lib/quiz/repository";
import type { QuizInput, QuizQuestionInput } from "@/lib/quiz/types";
import { ListChecks } from "lucide-react";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";

export const metadata = { title: "Quiz bearbeiten | Admin" };

type Params = { params: Promise<{ id: string }> };

export type QuizSaveResult = { error: string | null; id?: string };

export default async function QuizEditorPage({ params }: Params) {
  await requireAdminAccess();

  // Modul aus -> Route existiert nicht. Kommt zusätzlich zum Admin-Guard.
  if (!(await getModuleConfig()).quiz) notFound();

  const { id } = await params;
  const isNew = id === "new";

  const quiz = isNew ? null : await getQuizWithQuestionsById(id);
  if (!isNew && !quiz) notFound();

  async function saveAction(
    meta: QuizInput,
    questions: QuizQuestionInput[],
    close: boolean,
  ): Promise<QuizSaveResult> {
    "use server";
    await requireAdminAccess();
    try {
      let quizId: string;
      let slug: string;
      if (isNew) {
        const created = await createQuiz(meta);
        quizId = created.id;
        slug = created.slug;
      } else {
        const updated = await updateQuiz(id, meta);
        quizId = updated.id;
        slug = updated.slug;
      }
      await replaceQuizQuestions(quizId, questions);
      revalidatePath("/admin/quiz");
      revalidatePath(`/quiz/${slug}`);
      if (close) redirect("/admin/quiz");
      return { error: null, id: quizId };
    } catch (err: unknown) {
      // redirect() throws a special error we must rethrow
      if (err && typeof err === "object" && "digest" in err) throw err;
      return { error: err instanceof Error ? err.message : "Speichern fehlgeschlagen" };
    }
  }

  return (
    <main className="mx-auto w-full max-w-4xl px-6 py-8">
      <AdminPageHeader
        title={isNew ? "Neues Quiz" : quiz?.title || "Quiz"}
        icon={<ListChecks className="h-5 w-5" />}
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Quiz", href: "/admin/quiz" },
          { label: isNew ? "Neu" : quiz?.title || "Bearbeiten" },
        ]}
      />
      <QuizEditor quiz={quiz} onSave={saveAction} />
    </main>
  );
}
