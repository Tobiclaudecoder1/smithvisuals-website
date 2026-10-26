import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/site/motion";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { ButtonLink, Container, CtaBand, Eyebrow, SectionHeading } from "@/components/smith/ui";
import { HeroStage } from "@/components/smith/hero-stage";
import { ClientMarquee } from "@/components/smith/client-marquee";
import { MoreWork } from "@/components/smith/more-work";
import { ServicesBento } from "@/components/smith/services-bento";
import { WorkBento } from "@/components/smith/work-bento";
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
  // Alles, was nicht hervorgehoben ist, liegt unter „Weitere Arbeiten“ in Mappen.
  const moreWork = portfolio.projects.filter((p) => !work.some((w) => w.slug === p.slug)).slice(0, 6);
  // Ältere gespeicherte Leistungen haben noch keine Medien: dann die des Code-Defaults mit gleichem Link.
  const services = c.services.items.map((s) => {
    const d = HOME_DEFAULTS.services.items.find((x) => x.href === s.href);
    return { ...s, posterSrc: s.posterSrc || d?.posterSrc || "", previewSrc: s.previewSrc || (s.posterSrc ? "" : d?.previewSrc || "") };
  });

  const sections: Record<string, React.ReactNode> = {
    hero: (
      <HeroStage
        eyebrow={c.hero.eyebrow}
        titleLine1={c.hero.titleLine1}
        titleLine2={c.hero.titleLine2}
        lead={c.hero.lead}
        rotatingWords={c.hero.rotatingWords}
        primaryLabel={c.hero.primaryLabel}
        primaryHref={c.hero.primaryHref}
        secondaryLabel={c.hero.secondaryLabel}
        secondaryHref={c.hero.secondaryHref}
        videoSrc={c.hero.videoSrc}
        posterSrc={c.hero.posterSrc}
      />
    ),

    clients:
      clients.length > 0 ? (
        <section aria-label={c.clients.eyebrow} className="border-y border-sv-line py-12">
          <Container>
            <Eyebrow>{c.clients.eyebrow}</Eyebrow>
          </Container>
          <ClientMarquee clients={clients} />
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
          <WorkBento projects={work} />
          <MoreWork title={c.work.moreTitle} projects={moreWork} />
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
          <ServicesBento items={services} />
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
