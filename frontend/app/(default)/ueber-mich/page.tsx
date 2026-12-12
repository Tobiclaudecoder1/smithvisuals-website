import type { Metadata } from "next";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import { UEBER_MICH_PAGE_DEFAULTS } from "@/lib/site/ueber-mich-content";
import { mergeContent } from "@/lib/site/merge-content";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { getStudio } from "@/lib/site/studio";
import { getKontaktSection } from "@/lib/site/kontakt-section";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { UeberMichSection } from "@/components/sv/home/ueber-mich";
import { HerzensprojektSection } from "@/components/sv/home/herzensprojekt";
import { KontaktSection } from "@/components/sv/home/kontakt";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/ueber-mich");
  return buildMetadata(seo, {
    route: "/ueber-mich",
    keywords: ["Tobiasz Smith", "Videograf Köln", "Videoproduzent Bonn", "Smith Visuals"],
    fallback: {
      title: "Über mich: Tobiasz Smith, Videoproduzent aus Köln",
      description:
        "Tobiasz Smith produziert seit 2022 Video-Content für Unternehmen, Events und Podcasts. Aus Rösrath bei Köln, deutschlandweit unterwegs.",
    },
  });
}

export default async function UeberMichPage() {
  const [{ props }, studio, kontakt] = await Promise.all([getPageDefaults("ueber-mich"), getStudio(), getKontaktSection()]);
  const pageProps = (props ?? {}) as Record<string, unknown>;
  const c = mergeContent(UEBER_MICH_PAGE_DEFAULTS, pageProps);

  const sections: Record<string, React.ReactNode> = {
    ueberMich: <UeberMichSection c={c.ueberMich} studio={studio} as="h1" />,
    film: <HerzensprojektSection c={c.film} />,
    kontakt: <KontaktSection c={kontakt} studio={studio} />,
  };

  return (
    <main id="main-content">
      <PageSectionsRenderer
        slug="ueber-mich"
        pageProps={pageProps}
        defaultOrder={PAGE_SECTION_DEFS["ueber-mich"].map((d) => d.key)}
        sections={sections}
      />
    </main>
  );
}
