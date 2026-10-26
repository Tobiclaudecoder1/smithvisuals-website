import type { Metadata } from "next";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { Container, CtaBand, PageHero } from "@/components/smith/ui";
import { PortfolioGrid } from "@/components/smith/portfolio-grid";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { getPortfolio } from "@/lib/site/portfolio";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/portfolio");
  return buildMetadata(seo, {
    route: "/portfolio",
    keywords: ["Portfolio", "Imagefilm", "Reels", "Aftermovie", "Produktfotografie", "Air-to-Air"],
    fallback: {
      title: "Portfolio",
      description: "Imagefilme, Reels, Aftermovies und Fotografie von Smith Visuals: ausgewählte Projekte für Marken, Schulen und Unternehmen.",
    },
  });
}

export default async function PortfolioPage() {
  const [{ props }, c] = await Promise.all([getPageDefaults("portfolio"), getPortfolio()]);
  const pageProps = (props ?? {}) as Record<string, unknown>;

  const sections: Record<string, React.ReactNode> = {
    hero: <PageHero eyebrow={c.hero.eyebrow} title={c.hero.title} lead={c.hero.lead} />,
    projects: (
      <section className="py-16 sm:py-24">
        <Container>
          <PortfolioGrid projects={c.projects} />
        </Container>
      </section>
    ),
    cta: <CtaBand title={c.cta.title} lead={c.cta.lead} label={c.cta.label} href={c.cta.href} />,
  };

  return (
    <PageSectionsRenderer
      slug="portfolio"
      pageProps={pageProps}
      defaultOrder={PAGE_SECTION_DEFS.portfolio.map((d) => d.key)}
      sections={sections}
    />
  );
}
