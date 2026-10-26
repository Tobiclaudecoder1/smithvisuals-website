import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/site/motion";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { ButtonLink, Container, CtaBand, Eyebrow, SectionHeading } from "@/components/smith/ui";
import { ProjectCard } from "@/components/smith/project-card";
import { RotatingWords } from "@/components/smith/rotating-words";
import { Testimonials } from "@/components/smith/testimonials";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import { HOME_DEFAULTS } from "@/lib/site/home-content";
import { mergeContent } from "@/lib/site/merge-content";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { getPortfolio } from "@/lib/site/portfolio";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/");
  return buildMetadata(seo, {
    route: "/",
    keywords: ["Videograf Köln", "Videograf Bonn", "Imagefilm", "Reels", "Fotograf NRW", "Aftermovie", "Produktfotografie"],
    fallback: {
      title: "Videografie & Fotografie aus Köln/Bonn",
      description:
        "Cineastische Imagefilme, Reels und hochwertige Fotos für Unternehmen, Marken, Schulen und Akademien in Köln, Bonn und ganz NRW.",
    },
  });
}

export default async function HomePage() {
  const [{ props }, portfolio] = await Promise.all([getPageDefaults("home"), getPortfolio()]);
  const pageProps = (props ?? {}) as Record<string, unknown>;
  const c = mergeContent(HOME_DEFAULTS, pageProps);
  const featured = portfolio.projects.filter((p) => p.featured);
  const work = (featured.length > 0 ? featured : portfolio.projects).slice(0, 5);
  const clients = c.clients.items.filter((l) => l && l.logo);

  const sections: Record<string, React.ReactNode> = {
    hero: (
      <section className="relative flex min-h-[100svh] items-end overflow-hidden">
        <video
          className="absolute inset-0 h-full w-full object-cover"
          src={c.hero.videoSrc}
          poster={c.hero.posterSrc}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden
        />
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(6,7,9,0.55)_0%,rgba(6,7,9,0.15)_35%,rgba(6,7,9,0.65)_70%,#060709_100%)]" />
        <div aria-hidden className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_80%,rgba(161,25,25,0.35),transparent_55%)]" />

        <Container className="relative pb-14 pt-40 sm:pb-20">
          <div className="flex items-center gap-3 text-[0.68rem] font-semibold uppercase tracking-[0.28em] text-sv-paper/80">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-sv-red-bright opacity-60 motion-reduce:animate-none" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-sv-red-bright" />
            </span>
            {c.hero.eyebrow}
          </div>
          <h1 className="mt-6 text-[clamp(4.2rem,13.5vw,13.5rem)] leading-[0.82] text-sv-paper">
            <span className="block">{c.hero.titleLine1}</span>
            <span className="block text-sv-red-bright">{c.hero.titleLine2}</span>
          </h1>
          <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-xl">
              <p className="text-base leading-relaxed text-sv-paper/80 sm:text-lg">{c.hero.lead}</p>
              <p className="mt-6 font-league text-3xl uppercase text-sv-paper/50 sm:text-4xl">
                Ich produziere <RotatingWords words={c.hero.rotatingWords} />
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <ButtonLink href={c.hero.primaryHref}>{c.hero.primaryLabel}</ButtonLink>
              <ButtonLink href={c.hero.secondaryHref} variant="outline">
                {c.hero.secondaryLabel}
              </ButtonLink>
            </div>
          </div>
        </Container>
      </section>
    ),

    clients:
      clients.length > 0 ? (
        <section aria-label={c.clients.eyebrow} className="border-y border-sv-line py-12">
          <Container>
            <Eyebrow>{c.clients.eyebrow}</Eyebrow>
          </Container>
          <div className="relative mt-10 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
            <ul className="flex w-max animate-sv-marquee items-center hover:[animation-play-state:paused]">
              {[...clients, ...clients].map((logo, i) => {
                const img = (
                  <span className="relative block h-12 w-36 sm:h-14 sm:w-44">
                    <Image src={logo.logo} alt={i < clients.length ? logo.name : ""} fill sizes="176px" className="object-contain brightness-0 invert" />
                  </span>
                );
                return (
                  <li key={`${logo.name}-${i}`} aria-hidden={i >= clients.length} className="px-8 opacity-45 transition-opacity duration-300 hover:opacity-100 sm:px-12">
                    {logo.href ? (
                      <a href={logo.href} target="_blank" rel="noopener noreferrer" tabIndex={i >= clients.length ? -1 : undefined}>
                        {img}
                      </a>
                    ) : (
                      img
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null,

    work: (
      <section className="py-24 sm:py-36">
        <Container>
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <SectionHeading eyebrow={c.work.eyebrow} title={c.work.title} lead={c.work.lead} />
            <Reveal className="shrink-0">
              <ButtonLink href="/portfolio" variant="outline">
                {c.work.linkLabel}
              </ButtonLink>
            </Reveal>
          </div>
          <ul className="mt-16 grid gap-x-8 gap-y-16 md:grid-cols-6">
            {work.map((p, i) => (
              <Reveal
                as="li"
                key={p.slug}
                delay={(i % 3) * 80}
                className={
                  i === 0
                    ? "md:col-span-4"
                    : i === 1
                      ? "md:col-span-2 md:mt-40"
                      : i === 2
                        ? "md:col-span-2"
                        : i === 3
                          ? "md:col-span-2 md:mt-24"
                          : "md:col-span-2 md:mt-48"
                }
              >
                <ProjectCard
                  project={p}
                  index={i}
                  aspect={i === 0 ? "aspect-[16/10]" : "aspect-[4/5]"}
                  sizes={i === 0 ? "(min-width: 768px) 66vw, 100vw" : "(min-width: 768px) 33vw, 100vw"}
                  priority={i === 0}
                />
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>
    ),

    intro: (
      <section className="relative overflow-hidden border-y border-sv-line bg-[#08090b] py-24 sm:py-36">
        <Container className="grid items-center gap-16 lg:grid-cols-2 lg:gap-24">
          <Reveal className="relative">
            <div className="relative mx-auto aspect-[4/5] max-w-xl overflow-hidden bg-black">
              <Image src={c.intro.imageSrc} alt={c.intro.imageAlt} fill sizes="(min-width: 1024px) 45vw, 100vw" className="scale-[1.35] object-cover object-[50%_75%]" />
            </div>
            <div aria-hidden className="absolute -bottom-6 -right-6 hidden h-40 w-40 border border-sv-red/60 lg:block" />
          </Reveal>
          <div>
            <SectionHeading eyebrow={c.intro.eyebrow} title={c.intro.title} />
            <Reveal delay={100}>
              <p className="mt-8 text-base leading-relaxed text-sv-paper/75 sm:text-lg">{c.intro.text}</p>
              <dl className="mt-12 grid grid-cols-3 gap-6 border-t border-sv-line pt-8">
                {c.intro.stats.map((s) => (
                  <div key={s.label}>
                    <dt className="sr-only">{s.label}</dt>
                    <dd className="font-league text-6xl leading-none text-sv-paper sm:text-7xl">{s.value}</dd>
                    <dd className="mt-3 text-xs uppercase tracking-[0.16em] text-sv-dim">{s.label}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-12">
                <ButtonLink href="/ueber-mich" variant="ghost">
                  Mehr über mich
                </ButtonLink>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>
    ),

    services: (
      <section className="py-24 sm:py-36">
        <Container>
          <SectionHeading eyebrow={c.services.eyebrow} title={c.services.title} lead={c.services.lead} />
          <ul className="mt-16 border-t border-sv-line">
            {c.services.items.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 80} className="border-b border-sv-line">
                <Link href={s.href || "/leistungen"} className="group relative grid gap-4 py-10 sm:grid-cols-[6rem_1fr_1.2fr_auto] sm:items-center sm:gap-10 sm:py-14">
                  <span className="text-sm font-semibold tracking-[0.2em] text-sv-red-bright">{s.number}</span>
                  <h3 className="text-5xl text-sv-paper transition-transform duration-500 group-hover:translate-x-2 sm:text-7xl">{s.title}</h3>
                  <p className="max-w-lg text-base leading-relaxed text-sv-dim">{s.text}</p>
                  <span aria-hidden className="hidden h-14 w-14 items-center justify-center rounded-full border border-sv-line text-xl text-sv-paper transition-all duration-500 group-hover:border-sv-red group-hover:bg-sv-red sm:flex">
                    →
                  </span>
                  <span aria-hidden className="absolute bottom-[-1px] left-0 h-px w-full origin-left scale-x-0 bg-sv-red-bright transition-transform duration-700 group-hover:scale-x-100" />
                </Link>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>
    ),

    testimonials: (
      <section className="border-y border-sv-line bg-[#08090b] py-24 sm:py-36">
        <Container>
          <SectionHeading eyebrow={c.testimonials.eyebrow} title={c.testimonials.title} lead={c.testimonials.lead} />
          <div className="mt-16">
            <Testimonials items={c.testimonials.items} />
          </div>
        </Container>
      </section>
    ),

    process: (
      <section className="py-24 sm:py-36">
        <Container>
          <SectionHeading eyebrow={c.process.eyebrow} title={c.process.title} />
          <ol className="mt-16 grid gap-px border border-sv-line bg-sv-line sm:grid-cols-2 lg:grid-cols-3">
            {c.process.steps.map((step, i) => (
              <Reveal as="li" key={step.title} delay={(i % 3) * 80} className="group relative bg-sv-ink p-8 transition-colors duration-500 hover:bg-[#0d0f12] sm:p-10">
                <span className="font-league text-8xl leading-none text-sv-paper/10 transition-colors duration-500 group-hover:text-sv-red/60">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <h3 className="mt-6 text-4xl text-sv-paper">{step.title}</h3>
                <p className="mt-4 text-sm leading-relaxed text-sv-dim">{step.text}</p>
              </Reveal>
            ))}
          </ol>
        </Container>
      </section>
    ),

    cta: <CtaBand eyebrow={c.cta.eyebrow} title={c.cta.title} lead={c.cta.lead} label={c.cta.label} href={c.cta.href} />,
  };

  return (
    <PageSectionsRenderer
      slug="home"
      pageProps={pageProps}
      defaultOrder={PAGE_SECTION_DEFS.home.map((d) => d.key)}
      sections={sections}
    />
  );
}
