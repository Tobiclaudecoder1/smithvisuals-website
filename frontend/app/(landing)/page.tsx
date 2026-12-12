import type { Metadata } from "next";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import { HOME_DEFAULTS } from "@/lib/site/home-content";
import { faqJsonLd } from "@/lib/site/home/faq";
import { mergeContent } from "@/lib/site/merge-content";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { getStudio } from "@/lib/site/studio";
import { getKontaktSection } from "@/lib/site/kontakt-section";
import { getFeaturedFaqItems } from "@/lib/site/faq-content";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { resolveSiteUrl } from "@/lib/site-url";
import { SvNav } from "@/components/sv/nav";
import { SvPreloader } from "@/components/sv/preloader";
import { HeroSplitSection } from "@/components/sv/home/hero-split";
import { HeroIntroSection } from "@/components/sv/home/hero-intro";
import { LogosSection } from "@/components/sv/home/logos";
import { ZielgruppenSection } from "@/components/sv/home/zielgruppen";
import { LeistungenSection } from "@/components/sv/home/leistungen";
import { PortfolioSection } from "@/components/sv/home/portfolio";
import { KennzahlenSection } from "@/components/sv/home/kennzahlen";
import { StimmenSection } from "@/components/sv/home/stimmen";
import { FaqSection } from "@/components/sv/home/faq";
import { KontaktSection } from "@/components/sv/home/kontakt";

const DESCRIPTION =
  "Videoproduktion aus Köln und Bonn: Short-Form-Videos, Event-Content und Podcasts für Unternehmen. Deutschlandweit im Einsatz.";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/");
  return buildMetadata(seo, {
    route: "/",
    keywords: ["Videoproduktion Köln", "Videoproduktion Bonn", "Short-Form-Videos", "Event-Video", "Aftermovie", "Imagefilm", "Podcast"],
    fallback: {
      title: "Videoproduktion Köln & Bonn für Unternehmen",
      description: DESCRIPTION,
    },
  });
}

export default async function HomePage() {
  const [{ props }, studio, kontakt, faqItems] = await Promise.all([
    getPageDefaults("home"),
    getStudio(),
    getKontaktSection(),
    getFeaturedFaqItems(),
  ]);
  const pageProps = (props ?? {}) as Record<string, unknown>;
  const c = mergeContent(HOME_DEFAULTS, pageProps);
  const faq = { ...c.faqKurz, items: faqItems };
  const siteUrl = await resolveSiteUrl();

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "LocalBusiness",
        name: studio.name,
        description: DESCRIPTION,
        founder: { "@type": "Person", name: studio.owner },
        email: studio.email,
        telephone: studio.phoneHref.replace(/^tel:/, ""),
        url: siteUrl,
        areaServed: ["Köln", "Bonn", "Nordrhein-Westfalen", "Deutschland"],
        address: {
          "@type": "PostalAddress",
          streetAddress: studio.street,
          postalCode: studio.city.split(" ")[0],
          addressLocality: studio.city.split(" ").slice(1).join(" "),
          addressCountry: "DE",
        },
        sameAs: [studio.instagramHref, studio.linkedinHref].filter(Boolean),
      },
      faqJsonLd(faq),
    ],
  };

  const sections: Record<string, React.ReactNode> = {
    // Die Hauptnavigation steht im Entwurf nach der Hero-Bühne und rastet beim Scrollen ein.
    heroSplit: (
      <>
        <HeroSplitSection c={c.heroSplit} chrome={c.chrome} />
        <SvNav chrome={c.chrome} instagramHref={studio.instagramHref} />
      </>
    ),
    heroIntro: <HeroIntroSection c={c.heroIntro} />,
    logos: <LogosSection c={c.logos} />,
    zielgruppen: <ZielgruppenSection c={c.zielgruppen} />,
    leistungen: <LeistungenSection c={c.leistungen} />,
    portfolio: <PortfolioSection c={c.portfolio} />,
    kennzahlen: <KennzahlenSection c={c.kennzahlen} />,
    stimmen: <StimmenSection c={c.stimmen} />,
    faqKurz: faq.items.length ? <FaqSection c={faq} allLabel={c.faqKurz.allLabel} allHref={c.faqKurz.allHref} /> : null,
    kontakt: <KontaktSection c={kontakt} studio={studio} />,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <SvPreloader />
      <main id="main-content">
        <PageSectionsRenderer
          slug="home"
          pageProps={pageProps}
          defaultOrder={PAGE_SECTION_DEFS.home.map((d) => d.key)}
          sections={sections}
        />
      </main>
    </>
  );
}
