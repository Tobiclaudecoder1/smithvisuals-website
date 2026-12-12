import type { Metadata } from "next";
import PageSectionsRenderer from "@/components/site/page-sections-renderer";
import { getPageDefaults } from "@/lib/page-builder/props-store";
import { EVENTS_DEFAULTS } from "@/lib/site/events-content";
import { faqJsonLd } from "@/lib/site/home/faq";
import { mergeContent } from "@/lib/site/merge-content";
import { PAGE_SECTION_DEFS } from "@/lib/site/page-sections";
import { getStudio } from "@/lib/site/studio";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { EventsFormate, EventsHero } from "@/components/sv/events/events-sections";
import { PortfolioSection } from "@/components/sv/home/portfolio";
import { PaketeSection } from "@/components/sv/home/pakete";
import { FaqSection } from "@/components/sv/home/faq";
import { KontaktSection } from "@/components/sv/home/kontakt";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/events");
  return buildMetadata(seo, {
    route: "/events",
    keywords: ["Eventvideo Köln", "Aftermovie Köln", "Eventfilm Bonn", "Event-Videograf NRW", "Panel-Talk Aufzeichnung"],
    fallback: {
      title: "Event-Videos & Aftermovies in Köln, Bonn und NRW",
      description:
        "Aftermovies, Teaser am nächsten Tag, Interviews vor Ort und Vorträge in voller Länge für Firmenevents, Kongresse und Messen. Köln, Bonn und deutschlandweit.",
    },
  });
}

export default async function EventsPage() {
  const [{ props }, studio] = await Promise.all([getPageDefaults("events"), getStudio()]);
  const pageProps = (props ?? {}) as Record<string, unknown>;
  const c = mergeContent(EVENTS_DEFAULTS, pageProps);

  const sections: Record<string, React.ReactNode> = {
    hero: <EventsHero c={c.hero} />,
    formate: <EventsFormate c={c.formate} />,
    referenzen: <PortfolioSection c={c.referenzen} id="referenzen" />,
    paket: <PaketeSection c={c.paket} />,
    faq: <FaqSection c={c.faq} />,
    kontakt: <KontaktSection c={c.kontakt} studio={studio} />,
  };

  const jsonLd = faqJsonLd(c.faq);

  return (
    <main id="main-content">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageSectionsRenderer
        slug="events"
        pageProps={pageProps}
        defaultOrder={PAGE_SECTION_DEFS.events.map((d) => d.key)}
        sections={sections}
      />
    </main>
  );
}
