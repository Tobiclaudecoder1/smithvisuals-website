import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Reveal } from "@/components/site/motion";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { ButtonLink, Container, CtaBand, PageHero, SectionHeading } from "@/components/smith/ui";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import { LEISTUNGEN_DEFAULTS } from "@/lib/site/leistungen-content";
import { mergeContent } from "@/lib/site/merge-content";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { cn } from "@/lib/utils";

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
        <Container className="space-y-24 sm:space-y-36">
          {c.disciplines.map((d, i) => (
            <div
              key={d.anchor || d.title}
              id={d.anchor || undefined}
              className="grid scroll-mt-28 items-center gap-12 lg:grid-cols-2 lg:gap-24"
            >
              <Reveal className={cn("relative", i % 2 === 1 && "lg:order-2")}>
                <div className={cn("relative overflow-hidden", d.mediaKind === "video" ? "mx-auto aspect-[9/14] max-w-md" : "aspect-[4/3]")}>
                  {d.mediaKind === "video" ? (
                    <video
                      src={d.mediaSrc}
                      poster={d.posterSrc || undefined}
                      autoPlay
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      aria-hidden
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  ) : d.mediaSrc ? (
                    <Image src={d.mediaSrc} alt="" fill sizes="(min-width: 1024px) 45vw, 100vw" className="object-cover" />
                  ) : null}
                </div>
              </Reveal>
              <Reveal delay={100}>
                <p className="text-sm font-semibold tracking-[0.2em] text-sv-red-bright">{d.number}</p>
                <h2 className="mt-4 text-[clamp(3rem,6vw,5.5rem)] text-sv-paper">{d.title}</h2>
                <p className="mt-6 max-w-xl text-base leading-relaxed text-sv-paper/75 sm:text-lg">{d.lead}</p>
                <ul className="mt-10 grid gap-px border border-sv-line bg-sv-line sm:grid-cols-2">
                  {d.bullets.map((b) => (
                    <li key={b} className="flex items-center gap-3 bg-sv-ink px-5 py-4 text-sm text-sv-paper/85">
                      <span aria-hidden className="h-1.5 w-1.5 shrink-0 rounded-full bg-sv-red-bright" />
                      {b}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>
          ))}
        </Container>
      </section>
    ),

    packages: (
      <section id="pakete" className="scroll-mt-20 border-y border-sv-line bg-[#08090b] py-24 sm:py-36">
        <Container>
          <SectionHeading eyebrow={c.packages.eyebrow} title={c.packages.title} lead={c.packages.lead} />
          <ul className="mt-16 grid gap-6 lg:grid-cols-3">
            {c.packages.items.map((p, i) => (
              <Reveal
                as="li"
                key={p.name}
                delay={i * 80}
                className={cn(
                  "relative flex flex-col border p-8 sm:p-10",
                  p.highlighted ? "border-sv-red bg-[linear-gradient(180deg,rgba(161,25,25,0.16),transparent_60%)]" : "border-sv-line bg-sv-ink",
                )}
              >
                {p.highlighted ? (
                  <span className="absolute -top-3 left-8 bg-sv-red px-3 py-1 text-[0.62rem] font-semibold uppercase tracking-[0.22em] text-white">
                    Empfehlung
                  </span>
                ) : null}
                <h3 className="text-7xl text-sv-paper">{p.name}</h3>
                <p className="mt-3 text-sm uppercase tracking-[0.16em] text-sv-dim">{p.claim}</p>
                <ul className="mt-8 flex-1 space-y-4 border-t border-sv-line pt-8">
                  {(p.features ?? []).map((f) => (
                    <li key={f} className="flex gap-3 text-sm leading-relaxed text-sv-paper/85">
                      <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-sv-red-bright" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                        <path d="M4 10.5l4 4 8-9" />
                      </svg>
                      {f}
                    </li>
                  ))}
                </ul>
                {p.photoAddon ? <p className="mt-8 border-t border-sv-line pt-6 text-xs leading-relaxed text-sv-dim">{p.photoAddon}</p> : null}
                <div className="mt-8">
                  <ButtonLink
                    href={`/kontakt?paket=${encodeURIComponent(p.name)}`}
                    variant={p.highlighted ? "solid" : "outline"}
                    className="w-full justify-between"
                  >
                    {c.packages.ctaLabel} · {p.name}
                  </ButtonLink>
                </div>
              </Reveal>
            ))}
          </ul>
          {c.packages.note ? <p className="mt-10 text-center text-sm text-sv-dim">{c.packages.note}</p> : null}
        </Container>
      </section>
    ),

    why: (
      <section className="py-24 sm:py-36">
        <Container>
          <SectionHeading eyebrow={c.why.eyebrow} title={c.why.title} />
          <ul className="mt-16 grid gap-x-12 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
            {c.why.items.map((w, i) => (
              <Reveal as="li" key={w.title} delay={(i % 3) * 80} className="border-t border-sv-line pt-8">
                <span className="text-xs font-semibold tracking-[0.2em] text-sv-red-bright">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-4 text-4xl text-sv-paper">{w.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-sv-dim">{w.text}</p>
              </Reveal>
            ))}
          </ul>
        </Container>
      </section>
    ),

    gear: (
      <section className="border-y border-sv-line py-16">
        <Container className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="sv-eyebrow">{c.gear.eyebrow}</p>
            <p className="mt-3 font-league text-4xl uppercase text-sv-paper">{c.gear.title}</p>
          </div>
          <ul className="flex flex-wrap gap-x-8 gap-y-3">
            {c.gear.items.map((g) => (
              <li key={g} className="font-league text-3xl uppercase text-sv-paper/45 sm:text-4xl">
                {g}
              </li>
            ))}
          </ul>
        </Container>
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
