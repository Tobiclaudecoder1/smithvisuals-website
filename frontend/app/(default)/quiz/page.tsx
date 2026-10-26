import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/site/motion";
import { getModuleConfig } from "@/lib/modules/module-store";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { getPublishedQuizzes } from "@/lib/quiz/repository";
import { QUIZ_MODE_SHORT_LABELS } from "@/lib/quiz/types";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/quiz");
  return await buildMetadata(seo, {
    route: "/quiz",
    keywords: ["Quiz", "Wissenstest"],
    fallback: {
      title: "Quiz",
      description: "Teste dein Wissen — alle verfügbaren Quizze im Überblick.",
    },
  });
}

export default async function QuizIndexPage() {
  // Modul aus -> die Route existiert nicht (kein 403, siehe /booking).
  if (!(await getModuleConfig()).quiz) notFound();

  // Published only — the app-level filter lives in getPublishedQuizzes()
  // (replacement for the removed quizzes_public_read RLS policy).
  const quizzes = await getPublishedQuizzes();

  return (
    <div className="bg-background">
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6 md:py-20">
          <Reveal>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-accent-ink">
              Mitmachen
            </p>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-primary sm:text-5xl">
              Quiz
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-foreground/75">
              Teste dein Wissen oder finde heraus, wo du stehst.
            </p>
          </Reveal>

          {quizzes.length === 0 ? (
            <Reveal delay={100}>
              <p className="mt-10 rounded-xl border border-border bg-secondary/40 p-8 text-center text-foreground/75">
                Aktuell ist kein Quiz veröffentlicht.
              </p>
            </Reveal>
          ) : (
            <ul className="mt-10 space-y-4">
              {quizzes.map((q, i) => (
                <Reveal as="li" key={q.id} delay={i * 60}>
                  <Link
                    href={`/quiz/${q.slug}`}
                    className="group flex items-start justify-between gap-4 rounded-xl border border-border bg-background p-6 transition-[transform,box-shadow,border-color] duration-200 ease-out hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-lg motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                  >
                    <span className="min-w-0">
                      <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-ink">
                        {QUIZ_MODE_SHORT_LABELS[q.mode] ?? "Quiz"}
                      </span>
                      <span className="mt-2 block text-xl font-bold text-primary group-hover:text-accent-ink">
                        {q.title}
                      </span>
                      {q.description ? (
                        <span className="mt-2 block leading-relaxed text-foreground/75">
                          {q.description}
                        </span>
                      ) : null}
                    </span>
                    <ArrowRight
                      className="mt-1 h-5 w-5 shrink-0 text-accent-ink transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                      aria-hidden
                    />
                  </Link>
                </Reveal>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
