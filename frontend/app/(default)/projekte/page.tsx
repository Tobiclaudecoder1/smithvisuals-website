import type { Metadata } from "next";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { getProjekteUebersicht } from "@/lib/site/projekte";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { getStudio } from "@/lib/site/studio";
import { getKontaktSection } from "@/lib/site/kontakt-section";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { PortfolioSection } from "@/components/sv/home/portfolio";
import { KontaktSection } from "@/components/sv/home/kontakt";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/projekte");
  return buildMetadata(seo, {
    route: "/projekte",
    keywords: ["Referenzen Videoproduktion", "Imagefilm Beispiele", "Social-Media-Videos Beispiele", "Aftermovie Beispiele"],
    fallback: {
      title: "Projekte: Short-Form-Content, Events und Imagefilme",
      description:
        "Referenzen aus Batch-Produktion, Event-Videos, Imagefilmen und Fotografie für Unternehmen, Bildungseinrichtungen und Marken.",
    },
  });
}

export default async function ProjektePage() {
  const [{ content, pageProps }, studio, kontakt] = await Promise.all([getProjekteUebersicht(), getStudio(), getKontaktSection()]);

  const sections: Record<string, React.ReactNode> = {
    uebersicht: <PortfolioSection c={content} as="h1" />,
    kontakt: <KontaktSection c={kontakt} studio={studio} />,
  };

  return (
    <main id="main-content">
      <PageSectionsRenderer
        slug="projekte"
        pageProps={pageProps}
        defaultOrder={PAGE_SECTION_DEFS.projekte.map((d) => d.key)}
        sections={sections}
      />
    </main>
  );
}
