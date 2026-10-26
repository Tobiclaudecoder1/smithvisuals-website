import type { Metadata } from "next";
import Image from "next/image";
import { Reveal } from "@/components/site/motion";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { ButtonLink, Container, CtaBand, Eyebrow, SectionHeading } from "@/components/smith/ui";
import { YouTubeFacade } from "@/components/smith/youtube-facade";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import { mergeContent } from "@/lib/site/merge-content";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { getStudio } from "@/lib/site/studio";
import { UEBER_MICH_DEFAULTS } from "@/lib/site/ueber-mich-content";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { cn } from "@/lib/utils";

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
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/3 h-[40rem] w-[40rem] -translate-x-1/2 rounded-full bg-sv-red/25 blur-[160px]" />
        <Container className="relative">
          <Reveal>
            <Eyebrow>{c.hero.eyebrow}</Eyebrow>
            <h1 className="mt-6 text-[clamp(4rem,14vw,14rem)] leading-[0.82] text-sv-paper">
              <span className="block">{c.hero.titleLine1}</span>
              <span className="block text-sv-red-bright">{c.hero.titleLine2}</span>
            </h1>
          </Reveal>
        </Container>
        <div className="relative mx-auto -mt-[6vw] aspect-[1807/1009] w-full max-w-[90rem]">
          <Image src={c.hero.imageSrc} alt={c.hero.imageAlt} fill priority sizes="(min-width: 1440px) 1440px, 100vw" className="object-contain object-bottom" />
          <div aria-hidden className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-sv-ink to-transparent" />
        </div>
        <Container className="relative -mt-24 pb-20 sm:-mt-32">
          <Reveal className="grid gap-8 lg:grid-cols-[auto_1fr] lg:items-end lg:gap-20">
            <p className="font-league text-5xl uppercase text-sv-paper sm:text-6xl">— {c.hero.signature}</p>
            <p className="max-w-2xl text-lg leading-relaxed text-sv-paper/80">{c.hero.lead}</p>
          </Reveal>
        </Container>
      </section>
    ),

    story: (
      <section className="py-24 sm:py-36">
        <Container className="grid gap-12 lg:grid-cols-[1fr_1.3fr] lg:gap-24">
          <SectionHeading eyebrow={c.story.eyebrow} title={c.story.title} />
          <Reveal delay={100} className="space-y-6 text-lg leading-relaxed text-sv-paper/80">
            {c.story.paragraphs.map((p, i) => (
              <p key={i} className={cn(i === 0 && "text-xl text-sv-paper sm:text-2xl sm:leading-relaxed")}>
                {p}
              </p>
            ))}
          </Reveal>
        </Container>
      </section>
    ),

    values: (
      <section className="border-y border-sv-line bg-[#08090b] py-24 sm:py-36">
        <Container>
          <SectionHeading eyebrow={c.values.eyebrow} title={c.values.title} />
          <ul className="mt-16 grid gap-px border border-sv-line bg-sv-line sm:grid-cols-2 lg:grid-cols-4">
            {c.values.items.map((v, i) => (
              <Reveal as="li" key={v.title} delay={i * 80} className="bg-sv-ink p-8 sm:p-10">
                <span className="font-league text-7xl leading-none text-sv-red/70">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-6 text-4xl text-sv-paper">{v.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-sv-dim">{v.text}</p>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>
    ),

    herzensprojekt: c.herzensprojekt.youtubeId.trim() ? (
      <section className="py-24 sm:py-36">
        <Container>
          <SectionHeading eyebrow={c.herzensprojekt.eyebrow} title={c.herzensprojekt.title} lead={c.herzensprojekt.text} />
          <Reveal className="mt-14">
            <YouTubeFacade id={c.herzensprojekt.youtubeId.trim()} title={c.herzensprojekt.title} posterSrc={c.herzensprojekt.posterSrc} />
          </Reveal>
        </Container>
      </section>
    ) : null,

    set: (
      <section className="border-t border-sv-line py-24 sm:py-36">
        <Container>
          <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <SectionHeading eyebrow={c.set.eyebrow} title={c.set.title} lead={c.set.lead} />
            <Reveal className="shrink-0">
              <ButtonLink href={studio.instagramHref} variant="outline">
                {c.set.instagramLabel}
              </ButtonLink>
            </Reveal>
          </div>
          <ul className="mt-14 columns-2 gap-3 sm:gap-5 lg:columns-4 [&>li]:mb-3 sm:[&>li]:mb-5">
            {c.set.images.map((src, i) => (
              <Reveal as="li" key={`${src}-${i}`} delay={(i % 4) * 60} className="break-inside-avoid">
                <a
                  href={studio.instagramHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative block overflow-hidden"
                  aria-label={`Am Set ${i + 1}, auf Instagram ansehen`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- Seitenverhältnis kommt aus dem Bild selbst */}
                  <img src={src} alt="" loading="lazy" className="w-full transition-transform duration-[1.2s] group-hover:scale-105" />
                  <span aria-hidden className="absolute inset-0 bg-sv-red/0 transition-colors duration-500 group-hover:bg-sv-red/20" />
                </a>
              </Reveal>
            ))}
          </ul>
        </Container>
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
