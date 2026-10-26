import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/site/motion";
import QuizRunner from "@/components/quiz/quiz-runner";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { getModuleConfig } from "@/lib/modules/module-store";
import { getPublishedQuizBySlug } from "@/lib/quiz/repository";
import { QUIZ_MODE_SHORT_LABELS } from "@/lib/quiz/types";


type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const quiz = await getPublishedQuizBySlug(slug).catch(() => null);
  const route = `/quiz/${slug}`;
  const seo = await getPageSeo(route);
  return await buildMetadata(seo, {
    route,
    keywords: ["Quiz"],
    fallback: {
      title: quiz?.title || "Quiz",
      description: quiz?.description || quiz?.intro || "Teste dein Wissen.",
    },
  });
}

export default async function QuizPage({ params }: Params) {
  if (!(await getModuleConfig()).quiz) notFound();

  const { slug } = await params;
  const quiz = await getPublishedQuizBySlug(slug).catch(() => null);
  if (!quiz) notFound();

  return (
    <div className="bg-background">
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 md:py-20">
          <Reveal>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-accent-ink">
              {QUIZ_MODE_SHORT_LABELS[quiz.mode] ?? "Quiz"}
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-primary sm:text-5xl">
              {quiz.title}
            </h1>
            {quiz.description && (
              <p className="mt-6 text-lg leading-relaxed text-foreground/75">{quiz.description}</p>
            )}
          </Reveal>
          <Reveal delay={120} className="mt-10">
            <QuizRunner quiz={quiz} />
          </Reveal>
        </div>
      </section>
    </div>
  );
}
