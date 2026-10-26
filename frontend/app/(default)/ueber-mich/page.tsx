import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/site/motion";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { ButtonLink, Container, CtaBand, Eyebrow, SectionHeading } from "@/components/smith/ui";
import { Parallax, ScrollScale } from "@/components/smith/motion/parallax";
import { ScrollWords } from "@/components/smith/motion/scroll-words";
import { SetGallery } from "@/components/smith/motion/set-gallery";
import { SplitReveal } from "@/components/smith/motion/split-reveal";
import { Spotlight } from "@/components/smith/motion/spotlight";
import { YouTubeFacade } from "@/components/smith/youtube-facade";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import { mergeContent } from "@/lib/site/merge-content";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { getStudio } from "@/lib/site/studio";
import { UEBER_MICH_DEFAULTS } from "@/lib/site/ueber-mich-content";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { cn } from "@/lib/utils";

// Bento der Arbeitsweise: breite und schmale Kacheln im Wechsel (6er-Raster).
const VALUE_SPANS = ["lg:col-span-4", "lg:col-span-2", "lg:col-span-2", "lg:col-span-4"];

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/ueber-mich");
  return buildMetadata(seo, {
    route: "/ueber-mich",
    keywords: ["Tobiasz Smith", "Videograf", "Fotograf", "Köln", "Bonn"],
    fallback: {
      title: "Über mich · Tobiasz Smith",
      description: "Tobiasz Smith, Videograf und Fotograf aus dem Raum Köln/Bonn, über seine Arbeit, seine Arbeitsweise und Smith Visuals.",
    },
  });
}

export default async function UeberMichPage() {
  const [{ props }, studio] = await Promise.all([getPageDefaults("ueber-mich"), getStudio()]);
  const pageProps = (props ?? {}) as Record<string, unknown>;
  const c = mergeContent(UEBER_MICH_DEFAULTS, pageProps);

  const sections: Record<string, React.ReactNode> = {
    hero: (
      <section className="relative overflow-hidden border-b border-sv-line pt-32 sm:pt-40">
        <Parallax distance={360} className="pointer-events-none absolute left-1/2 top-1/3">
          <div aria-hidden className="h-[40rem] w-[40rem] -translate-x-1/2 rounded-full bg-sv-red/25 blur-[160px]" />
        </Parallax>
        <Container className="relative z-10">
          <Reveal>
            <Eyebrow>{c.hero.eyebrow}</Eyebrow>
          </Reveal>
          <h1 className="mt-6 text-[clamp(4rem,14vw,14rem)] leading-[0.82] text-sv-paper">
            <SplitReveal text={c.hero.titleLine1} className="block" delay={60} />
            <SplitReveal text={c.hero.titleLine2} className="block text-sv-red-bright" delay={260} />
          </h1>
        </Container>
        {/* Portrait sinkt beim Scrollen langsamer weg und zoomt leicht heraus. */}
        <Parallax distance={140} scale={[1.06, 1]} className="relative mx-auto -mt-[6vw] aspect-[1807/1009] w-full max-w-[90rem]">
          <Image src={c.hero.imageSrc} alt={c.hero.imageAlt} fill priority sizes="(min-width: 1440px) 1440px, 100vw" className="object-contain object-bottom" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-sv-ink to-transparent" />
        </Parallax>
        <Container className="relative z-10 -mt-24 pb-20 sm:-mt-32">
          <Reveal className="grid gap-8 lg:grid-cols-[auto_1fr] lg:items-end lg:gap-20">
            <p className="font-league text-5xl uppercase text-sv-paper sm:text-6xl">— {c.hero.signature}</p>
            <p className="max-w-2xl text-lg leading-relaxed text-sv-paper/80">{c.hero.lead}</p>
          </Reveal>
        </Container>
      </section>
    ),

    // Erster Absatz belichtet sich beim Lesen Wort für Wort, der Rest folgt ruhig.
    story: (
      <section className="py-24 sm:py-36">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-24">
          <div className="lg:sticky lg:top-32 lg:self-start">
            <SectionHeading eyebrow={c.story.eyebrow} title={c.story.title} />
          </div>
          <div className="space-y-6 text-lg leading-relaxed text-sv-paper/80">
            {c.story.paragraphs.map((p, i) =>
              i === 0 ? (
                <ScrollWords key={i} text={p} className="text-2xl leading-snug text-sv-paper sm:text-3xl sm:leading-snug" />
              ) : (
                <Reveal key={i} delay={60}>
                  <p>{p}</p>
                </Reveal>
              ),
            )}
          </div>
        </Container>
      </section>
    ),

    values: (
      <section className="border-y border-sv-line bg-[#08090b] py-24 sm:py-36">
        <Container>
          <SectionHeading eyebrow={c.values.eyebrow} title={c.values.title} />
          <ul className="group/values mt-16 grid gap-3 sm:grid-cols-2 lg:grid-cols-6 lg:gap-4">
            {c.values.items.map((v, i) => (
              <Reveal as="li" key={v.title} delay={(i % 2) * 90} className={cn(VALUE_SPANS[i % VALUE_SPANS.length])}>
                <Spotlight
                  className={cn(
                    "group/value relative flex h-full min-h-60 flex-col justify-end overflow-hidden border border-sv-line bg-sv-ink p-7 sm:p-10 lg:min-h-80",
                    "transition-[opacity,border-color] duration-500 lg:group-hover/values:opacity-60 lg:hover:!opacity-100 hover:border-sv-paper/25",
                  )}
                >
                  <h3 className="text-[clamp(3rem,5vw,5.5rem)] text-sv-paper transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] lg:group-hover/value:-translate-y-1">
                    {v.title}
                  </h3>
                  <span aria-hidden className="mt-5 block h-px w-full origin-left scale-x-[0.12] bg-sv-red-bright transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover/value:scale-x-100" />
                  <p className="mt-5 max-w-md text-sm leading-relaxed text-sv-dim sm:text-base">{v.text}</p>
                </Spotlight>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>
    ),

    herzensprojekt: c.herzensprojekt.youtubeId.trim() ? (
      <section className="overflow-hidden py-24 sm:py-36">
        <Container>
          <SectionHeading eyebrow={c.herzensprojekt.eyebrow} title={c.herzensprojekt.title} lead={c.herzensprojekt.text} />
          {/* Der Film fährt beim Hereinscrollen auf volle Größe — wie Licht aus, Leinwand an. */}
          <ScrollScale from={0.86} className="mt-14 origin-top">
            <YouTubeFacade id={c.herzensprojekt.youtubeId.trim()} title={c.herzensprojekt.title} posterSrc={c.herzensprojekt.posterSrc} />
          </ScrollScale>
        </Container>
      </section>
    ) : null,

    set: (
      <section className="border-t border-sv-line pt-24 pb-12 sm:pt-36 lg:pb-0">
        <Container>
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <SectionHeading eyebrow={c.set.eyebrow} title={c.set.title} lead={c.set.lead} />
            <Reveal className="shrink-0">
              <ButtonLink href={studio.instagramHref} variant="outline">
                {c.set.instagramLabel}
              </ButtonLink>
            </Reveal>
          </div>
        </Container>
        <SetGallery images={c.set.images} href={studio.instagramHref} />
      </section>
    ),

    cta: <CtaBand title={c.cta.title} lead={c.cta.lead} label={c.cta.label} href={c.cta.href} />,
  };

  return (
    <PageSectionsRenderer
      slug="ueber-mich"
      pageProps={pageProps}
      defaultOrder={PAGE_SECTION_DEFS["ueber-mich"].map((d) => d.key)}
      sections={sections}
    />
  );
}
