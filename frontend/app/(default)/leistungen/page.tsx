import type { Metadata } from "next";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import { LEISTUNGEN_PAGE_DEFAULTS } from "@/lib/site/leistungen-content";
import { mergeContent } from "@/lib/site/merge-content";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { getStudio } from "@/lib/site/studio";
import { getKontaktSection } from "@/lib/site/kontakt-section";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { LeistungenSection } from "@/components/sv/home/leistungen";
import { ShortFormSection } from "@/components/sv/home/short-form";
import { ChanceSection } from "@/components/sv/home/chance";
import { UspSection } from "@/components/sv/home/usp";
import { KomplettSection } from "@/components/sv/home/komplett";
import { AblaufSection } from "@/components/sv/home/ablauf";
import { PaketeSection } from "@/components/sv/home/pakete";
import { KontaktSection } from "@/components/sv/home/kontakt";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/leistungen");
  return buildMetadata(seo, {
    route: "/leistungen",
    keywords: ["Social-Media-Videos Köln", "Batch-Produktion", "Reels für Unternehmen", "Imagefilm Bonn", "Videoproduktion Pakete"],
    fallback: {
      title: "Leistungen: Short-Form-Videos, Imagefilme und Komplett-Betreuung",
      description:
        "Content in Serie an einem Drehtag, Imagefilme, Fotos und auf Wunsch die komplette Betreuung Ihrer Kanäle. Ablauf und Pakete im Überblick.",
    },
  });
}

export default async function LeistungenPage() {
  const [{ props }, studio, kontakt] = await Promise.all([getPageDefaults("leistungen"), getStudio(), getKontaktSection()]);
  const pageProps = (props ?? {}) as Record<string, unknown>;
  const c = mergeContent(LEISTUNGEN_PAGE_DEFAULTS, pageProps);

  const sections: Record<string, React.ReactNode> = {
    leistungen: <LeistungenSection c={c.leistungen} as="h1" />,
    shortForm: <ShortFormSection c={c.shortForm} />,
    chance: <ChanceSection c={c.chance} />,
    usp: <UspSection c={c.usp} />,
    komplett: <KomplettSection c={c.komplett} />,
    ablauf: <AblaufSection c={c.ablauf} />,
    pakete: <PaketeSection c={c.pakete} />,
    kontakt: <KontaktSection c={kontakt} studio={studio} />,
  };

  return (
    <main id="main-content">
      <PageSectionsRenderer
        slug="leistungen"
        pageProps={pageProps}
        defaultOrder={PAGE_SECTION_DEFS.leistungen.map((d) => d.key)}
        sections={sections}
      />
    </main>
  );
}
