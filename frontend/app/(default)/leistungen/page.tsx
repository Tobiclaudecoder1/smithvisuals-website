import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/site/motion";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { DisciplineBento } from "@/components/smith/motion/discipline-bento";
import { PackageDeck } from "@/components/smith/motion/package-deck";
import { ScrollHighlight } from "@/components/smith/motion/scroll-words";
import { Container, CtaBand, PageHero, SectionHeading } from "@/components/smith/ui";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import { LEISTUNGEN_DEFAULTS } from "@/lib/site/leistungen-content";
import { mergeContent } from "@/lib/site/merge-content";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/leistungen");
  return buildMetadata(seo, {
    route: "/leistungen",
    keywords: ["Social Media Content", "Videografie", "Imagefilm", "Fotoshooting", "Content-Pakete", "Reels produzieren"],
    fallback: {
      title: "Leistungen & Pakete",
      description: "Social Media Content, Videografie und Foto-Shootings: drei Content-Pakete von Basic bis Premium, individuell zugeschnitten.",
    },
  });
}

export default async function LeistungenPage() {
  const { props } = await getPageDefaults("leistungen");
  const pageProps = (props ?? {}) as Record<string, unknown>;
  const c = mergeContent(LEISTUNGEN_DEFAULTS, pageProps);

  const sections: Record<string, React.ReactNode> = {
    hero: <PageHero eyebrow={c.hero.eyebrow} title={c.hero.title} lead={c.hero.lead} />,

    disciplines: (
      <section className="py-16 sm:py-24">
        <Container>
          <DisciplineBento items={c.disciplines} />
        </Container>
      </section>
    ),

    packages: (
      <section id="pakete" className="scroll-mt-20 overflow-hidden border-y border-sv-line bg-[#08090b] py-24 sm:py-36">
        <Container>
          <SectionHeading eyebrow={c.packages.eyebrow} title={c.packages.title} lead={c.packages.lead} />
          <PackageDeck items={c.packages.items} ctaLabel={c.packages.ctaLabel} />
          {c.packages.note ? (
            <Reveal>
              <p className="mt-10 text-center text-sm text-sv-dim">{c.packages.note}</p>
            </Reveal>
          ) : null}
        </Container>
      </section>
    ),

    // Argumente als Zeilen, die beim Scrollen nacheinander ins Licht kommen;
    // die Überschrift bleibt auf dem Desktop links stehen.
    why: (
      <section className="py-24 sm:py-36">
        <Container className="grid gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <SectionHeading eyebrow={c.why.eyebrow} title={c.why.title} />
          </div>
          <ul className="border-t border-sv-line">
            {c.why.items.map((w) => (
              <ScrollHighlight
                key={w.title}
                className="group grid gap-3 border-b border-sv-line py-8 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-baseline sm:gap-10 sm:py-10"
              >
                <h3 className="text-[clamp(2.25rem,4vw,3.5rem)] text-sv-paper transition-colors duration-300 group-hover:text-sv-red-bright">
                  {w.title}
                </h3>
                <p className="text-[0.95rem] leading-relaxed text-sv-dim sm:text-base">{w.text}</p>
              </ScrollHighlight>
            ))}
          </ul>
        </Container>
      </section>
    ),

    // Equipment als Laufband — der Bauchladen des Sets, ruhig im Hintergrund.
    gear: (
      <section className="overflow-hidden border-y border-sv-line py-14 sm:py-16">
        <Container>
          <p className="sv-eyebrow">{c.gear.eyebrow}</p>
          <h2 className="mt-3 text-4xl text-sv-paper">{c.gear.title}</h2>
        </Container>
        <ul className="sr-only">
          {c.gear.items.map((g) => (
            <li key={g}>{g}</li>
          ))}
        </ul>
        <div aria-hidden className="mt-8 flex w-max animate-sv-marquee hover:[animation-play-state:paused]">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex shrink-0 items-center">
              {c.gear.items.map((g) => (
                <span key={`${copy}-${g}`} className="flex items-center font-league text-5xl uppercase text-sv-paper/40 transition-colors duration-300 hover:text-sv-paper sm:text-7xl">
                  <span className="px-6 sm:px-10">{g}</span>
                  <span className="h-2 w-2 rounded-full bg-sv-red-bright" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>
    ),

    cta: <CtaBand title={c.cta.title} lead={c.cta.lead} label={c.cta.label} href={c.cta.href} />,
  };

  return (
    <>
      <nav aria-label="Leistungen" className="sr-only">
        {c.disciplines.map((d) => (
          <Link key={d.anchor} href={`#${d.anchor}`}>
            {d.title}
          </Link>
        ))}
      </nav>
      <PageSectionsRenderer
        slug="leistungen"
        pageProps={pageProps}
        defaultOrder={PAGE_SECTION_DEFS.leistungen.map((d) => d.key)}
        sections={sections}
      />
    </>
  );
}
