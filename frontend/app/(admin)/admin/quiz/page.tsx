import AdminPageHeader from "@/components/admin/shared/admin-page-header";
import QuizListClient from "@/components/admin/quiz/quiz-list-client";
import Loading from "@/components/layout/loading";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { getModuleConfig } from "@/lib/modules/module-store";
import { deleteQuiz, getAllQuizzes, updateQuiz } from "@/lib/quiz/repository";
import { ListChecks, Plus } from "lucide-react";
import { revalidatePath } from "next/cache";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Quiz | Admin" };

export type QuizActionResult = { error: string | null };

export default async function AdminQuizPage() {
  // Modul-Gate VOR der Suspense-Grenze. Dahinter sind die Header raus,
  // und notFound() liefert dann nur noch 404-Inhalt in einer 200-Antwort.
  if (!(await getModuleConfig()).quiz) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <AdminPageHeader
        title="Quiz"
        description="Interaktive, slug-adressierbare Quizze unter /quiz/… – niedrigschwellig, neutral."
        icon={<ListChecks className="h-5 w-5" />}
        breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Quiz" }]}
        actions={
          <Button asChild>
            <Link href="/admin/quiz/new">
              <Plus className="mr-1.5 h-4 w-4" /> Neues Quiz
            </Link>
          </Button>
        }
      />
      <Suspense fallback={<Loading label="Quizze werden geladen…" animation="spinner" />}>
        <QuizContent />
      </Suspense>
    </main>
  );
}

async function QuizContent() {
  noStore();
  await connection();
  await requireAdminAccess();

  const quizzes = await getAllQuizzes();

  async function deleteAction(id: string): Promise<QuizActionResult> {
    "use server";
    await requireAdminAccess();
    try {
      await deleteQuiz(id);
      revalidatePath("/admin/quiz");
      return { error: null };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : "Löschen fehlgeschlagen" };
    }
  }

  async function toggleAction(id: string, isPublished: boolean): Promise<QuizActionResult> {
    "use server";
    await requireAdminAccess();
    try {
      const q = await updateQuiz(id, { is_published: isPublished });
      revalidatePath("/admin/quiz");
      revalidatePath(`/quiz/${q.slug}`);
      return { error: null };
    } catch (err: unknown) {
      return { error: err instanceof Error ? err.message : "Aktualisierung fehlgeschlagen" };
    }
  }

  return (
    <QuizListClient quizzes={quizzes} deleteAction={deleteAction} toggleAction={toggleAction} />
  );
}
