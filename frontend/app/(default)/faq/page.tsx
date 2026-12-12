import type { Metadata } from "next";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { getFaqPage } from "@/lib/site/faq-content";
import { faqJsonLd } from "@/lib/site/home/faq";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { getStudio } from "@/lib/site/studio";
import { getKontaktSection } from "@/lib/site/kontakt-section";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { FaqSection } from "@/components/sv/home/faq";
import { KontaktSection } from "@/components/sv/home/kontakt";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/faq");
  return buildMetadata(seo, {
    route: "/faq",
    keywords: ["Videoproduktion Kosten", "Imagefilm Kosten", "Ablauf Videoproduktion", "Nutzungsrechte Video"],
    fallback: {
      title: "Häufige Fragen zur Videoproduktion",
      description:
        "Ablauf, Dreh, Lieferzeiten, Kosten, Nutzungsrechte und Social Media: Antworten auf die häufigsten Fragen zur Zusammenarbeit.",
    },
  });
}

export default async function FaqPage() {
  const [{ content: c, pageProps }, studio, kontakt] = await Promise.all([getFaqPage(), getStudio(), getKontaktSection()]);

  const sections: Record<string, React.ReactNode> = {
    faq: <FaqSection c={c.faq} as="h1" search />,
    kontakt: <KontaktSection c={kontakt} studio={studio} />,
  };

  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd(c.faq)).replace(/</g, "\\u003c") }}
      />
      <PageSectionsRenderer
        slug="faq"
        pageProps={pageProps}
        defaultOrder={PAGE_SECTION_DEFS.faq.map((d) => d.key)}
        sections={sections}
      />
    </main>
  );
}
