import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Reveal } from "@/components/site/motion";
import { ButtonLink, Container, CtaBand } from "@/components/smith/ui";
import { ProjectGallery } from "@/components/smith/project-gallery";
import { ProjectCard } from "@/components/smith/project-card";
import { ArrowIcon } from "@/components/smith/loop-video";
import { getPortfolio } from "@/lib/site/portfolio";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";

type Params = { params: Promise<{ slug: string }> };

// Die Projekte kommen aus der Seite „portfolio" — eine Projektseite gibt es,
// solange dort ein Eintrag mit diesem Slug steht.
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const { projects } = await getPortfolio();
  const project = projects.find((p) => p.slug === slug);
  if (!project) return {};
  const route = `/portfolio/${project.slug}`;
  const seo = await getPageSeo(route);
  const metadata = await buildMetadata(seo, {
    route,
    keywords: [project.title, project.client, project.category, ...project.services],
    fallback: {
      title: `${project.title} · ${project.category}`,
      description: project.summary.slice(0, 158),
    },
  });
  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, images: [{ url: project.cover, alt: project.title }] },
  };
}

export default async function ProjectPage({ params }: Params) {
  const { slug } = await params;
  const portfolio = await getPortfolio();
  const index = portfolio.projects.findIndex((p) => p.slug === slug);
  if (index < 0) notFound();
  const project = portfolio.projects[index];
  const next = portfolio.projects[(index + 1) % portfolio.projects.length];
  const others = portfolio.projects.filter((p) => p.slug !== project.slug && p.slug !== next?.slug).slice(0, 3);

  // Kunde nur, wenn er nicht schon im Titel steht (z. B. „Berufskolleg Bleibergquelle").
  const facts = [
    { label: "Kunde", value: project.client === project.title ? "" : project.client },
    { label: "Kategorie", value: project.category },
    { label: "Jahr", value: project.year },
  ].filter((f) => f.value);

  return (
    <article>
      <header className="relative flex min-h-[88svh] items-end overflow-hidden">
        <Image src={project.cover} alt="" fill priority sizes="100vw" className="object-cover opacity-55" />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(6,7,9,0.7)_0%,rgba(6,7,9,0.35)_40%,#060709_100%)]" />
        <Container className="relative pb-16 pt-40 sm:pb-24">
          <Reveal>
            <Link
              href="/portfolio"
              className="inline-flex min-h-11 items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-sv-paper/70 transition-colors hover:text-sv-paper focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sv-red-bright"
            >
              <ArrowIcon className="rotate-180" />
              Portfolio
            </Link>
            <h1 className="mt-8 text-[clamp(4rem,12vw,11rem)] leading-[0.85] text-sv-paper">{project.title}</h1>
            {project.tagline ? (
              <p className="mt-6 font-league text-3xl uppercase text-sv-red-bright sm:text-5xl">{project.tagline}</p>
            ) : null}
          </Reveal>
        </Container>
      </header>

      <section className="border-y border-sv-line">
        <Container className="grid gap-12 py-16 lg:grid-cols-[1fr_1.4fr] lg:gap-24 lg:py-24">
          <Reveal>
            <dl className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-1">
              {facts.map((f) => (
                <div key={f.label} className="border-t border-sv-line pt-4">
                  <dt className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-sv-dim">{f.label}</dt>
                  <dd className="mt-2 text-lg text-sv-paper">{f.value}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
          <Reveal delay={100}>
            <p className="text-xl font-light leading-relaxed text-sv-paper/85 sm:text-2xl">{project.summary}</p>
            {project.services.length > 0 ? (
              <ul className="mt-10 flex flex-wrap gap-2" aria-label="Leistungen im Projekt">
                {project.services.map((s) => (
                  <li key={s} className="border border-sv-line px-4 py-2 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-sv-paper/75">
                    {s}
                  </li>
                ))}
              </ul>
            ) : null}
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3">
              {project.instagramHref ? (
                <ButtonLink href={project.instagramHref} variant="ghost">
                  {project.instagramHandle || "Instagram"}
                </ButtonLink>
              ) : null}
              {project.websiteHref ? (
                <ButtonLink href={project.websiteHref} variant="ghost">
                  Website des Kunden
                </ButtonLink>
              ) : null}
            </div>
          </Reveal>
        </Container>
      </section>

      {project.media.length > 0 ? (
        <section className="py-16 sm:py-24" aria-label="Medien">
          <Container>
            <ProjectGallery media={project.media} projectTitle={project.title} />
          </Container>
        </section>
      ) : null}

      {next && next.slug !== project.slug ? (
        <section className="border-t border-sv-line">
          <Link href={`/portfolio/${next.slug}`} className="group relative block overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-sv-red-bright">
            <Image src={next.cover} alt="" fill sizes="100vw" className="object-cover opacity-30 transition-[transform,opacity] duration-[1.2s] group-hover:scale-105 group-hover:opacity-50 group-focus-visible:opacity-50" />
            <Container className="relative flex flex-col gap-4 py-24 sm:flex-row sm:items-end sm:justify-between sm:py-36">
              <div>
                <p className="text-[0.68rem] font-semibold uppercase tracking-[0.24em] text-sv-paper/70">Nächstes Projekt</p>
                <p className="mt-5 font-league text-[clamp(3.5rem,10vw,9rem)] uppercase leading-[0.85] text-sv-paper">{next.title}</p>
              </div>
              <span aria-hidden className="flex h-20 w-20 shrink-0 items-center justify-center border border-sv-paper/30 text-sv-paper transition-colors duration-500 group-hover:border-sv-red group-hover:bg-sv-red">
                <ArrowIcon className="h-6 w-6" />
              </span>
            </Container>
          </Link>
        </section>
      ) : null}

      {others.length > 1 ? (
        <section className="border-t border-sv-line py-24">
          <Container>
            <h2 className="text-[clamp(2.5rem,5vw,4rem)] text-sv-paper">Weitere Arbeiten</h2>
            <ul className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
              {others.map((p) => (
                <li key={p.slug}>
                  <ProjectCard project={p} aspect="aspect-[4/3]" />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      <CtaBand title={portfolio.cta.title} lead={portfolio.cta.lead} label={portfolio.cta.label} href={portfolio.cta.href} />
    </article>
  );
}
