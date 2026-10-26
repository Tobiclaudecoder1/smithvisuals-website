import Script from "next/script";

type AnyRecord = Record<string, unknown>;

/**
 * Escapes a JSON-LD payload so it cannot break out of a <script> tag if any
 * field contains `</script>` or a unicode line separator. Standard SSR
 * safety wrapper — required because JSON.stringify alone does NOT escape
 * `<`, `>`, or U+2028 / U+2029.
 */
function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/**
 * Die Basis-URL kommt als Parameter herein, nicht aus einer Modul-Konstante.
 *
 * Grund: sie steht erst im Request fest (siehe lib/site-url.ts). Eine Konstante
 * hier waere in einem geteilten Image fuer alle Instanzen dieselbe, und
 * strukturierte Daten mit fremder Domain sind schlimmer als gar keine.
 *
 * Aufrufer holen sie mit `await resolveSiteUrl()` und reichen sie durch.
 */

import { SITE_NAME } from "@/lib/brand-config";
export { SITE_NAME };

/**
 * Drops one or more JSON-LD blocks into the document head/body.
 * Each entry is serialised as its own <script type="application/ld+json">
 * so search engines and LLM crawlers can pick them up independently.
 */
export function JsonLd({ data }: { data: AnyRecord | AnyRecord[] }) {
  const entries = Array.isArray(data) ? data : [data];
  return (
    <>
      {entries.map((entry, i) => (
        <Script
          key={i}
          id={`schema-${(entry["@type"] as string) ?? "node"}-${i}`}
          type="application/ld+json"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{ __html: safeJsonForScript(entry) }}
        />
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Reusable schema builders
// ---------------------------------------------------------------------------

export function webPageSchema(opts: {
  siteUrl: string;
  route: string;
  name: string;
  description: string;
  primaryImage?: string;
  breadcrumb?: Array<{ name: string; url: string }>;
}): AnyRecord {
  const url = `${opts.siteUrl}${opts.route}`;
  const schema: AnyRecord = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    url,
    name: opts.name,
    description: opts.description,
    inLanguage: "de-DE",
    isPartOf: { "@id": `${opts.siteUrl}/#website` },
    about: { "@id": `${opts.siteUrl}/#organization` },
    primaryImageOfPage: opts.primaryImage
      ? { "@type": "ImageObject", url: opts.primaryImage }
      : undefined,
  };
  if (opts.breadcrumb && opts.breadcrumb.length > 0) {
    schema.breadcrumb = {
      "@type": "BreadcrumbList",
      itemListElement: opts.breadcrumb.map((b, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: b.name,
        item: b.url.startsWith("http") ? b.url : `${opts.siteUrl}${b.url}`,
      })),
    };
  }
  return schema;
}

export function breadcrumbSchema(
  siteUrl: string,
  trail: Array<{ name: string; url: string }>,
): AnyRecord {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((b, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: b.name,
      item: b.url.startsWith("http") ? b.url : `${siteUrl}${b.url}`,
    })),
  };
}

export function faqSchema(
  items: Array<{ question: string; answer: string }>,
): AnyRecord {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.question,
      acceptedAnswer: { "@type": "Answer", text: it.answer },
    })),
  };
}

export function contactPageSchema(opts: { siteUrl: string; route: string }): AnyRecord {
  return {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    "@id": `${opts.siteUrl}${opts.route}#contact`,
    url: `${opts.siteUrl}${opts.route}`,
    name: `Kontakt — ${SITE_NAME}`,
    inLanguage: "de-DE",
    isPartOf: { "@id": `${opts.siteUrl}/#website` },
    about: { "@id": `${opts.siteUrl}/#organization` },
  };
}

export function articleSchema(opts: {
  siteUrl: string;
  slug: string;
  title: string;
  description?: string;
  image?: string;
  authorName?: string;
  datePublished?: string;
  dateModified?: string;
}): AnyRecord {
  const url = `${opts.siteUrl}/blog/${opts.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    headline: opts.title,
    description: opts.description,
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    image: opts.image ? [opts.image] : undefined,
    datePublished: opts.datePublished,
    dateModified: opts.dateModified ?? opts.datePublished,
    inLanguage: "de-DE",
    author: opts.authorName
      ? { "@type": "Person", name: opts.authorName }
      : { "@id": `${opts.siteUrl}/about-me#person` },
    publisher: { "@id": `${opts.siteUrl}/#organization` },
  };
}

export function eventSchema(opts: {
  siteUrl: string;
  slug: string;
  name: string;
  description?: string | null;
  image?: string | null;
  startDate: string;
  endDate?: string | null;
  location?: string | null;
  priceCents?: number | null;
  currency?: string;
  registrationOpen?: boolean;
}): AnyRecord {
  const url = `${opts.siteUrl}/events/${opts.slug}`;
  const isOnline = !opts.location || /online/i.test(opts.location);
  const schema: AnyRecord = {
    "@context": "https://schema.org",
    "@type": "Event",
    "@id": `${url}#event`,
    name: opts.name,
    description: opts.description ?? undefined,
    url,
    startDate: opts.startDate,
    endDate: opts.endDate ?? undefined,
    image: opts.image ? [opts.image] : undefined,
    eventStatus: "https://schema.org/EventScheduled",
    eventAttendanceMode: isOnline
      ? "https://schema.org/OnlineEventAttendanceMode"
      : "https://schema.org/OfflineEventAttendanceMode",
    location: opts.location
      ? { "@type": "Place", name: opts.location, address: opts.location }
      : { "@type": "VirtualLocation", url },
    organizer: { "@id": `${opts.siteUrl}/#organization` },
    inLanguage: "de-DE",
  };
  if (opts.priceCents != null) {
    schema.offers = {
      "@type": "Offer",
      price: (opts.priceCents / 100).toFixed(2),
      priceCurrency: opts.currency ?? "EUR",
      availability: opts.registrationOpen
        ? "https://schema.org/InStock"
        : "https://schema.org/SoldOut",
      url,
    };
  }
  return schema;
}

export function productSchema(opts: {
  siteUrl: string;
  slug: string;
  name: string;
  description?: string | null;
  image?: string | null;
  priceCents: number;
  currency: string;
  inStock: boolean;
}): AnyRecord {
  const url = `${opts.siteUrl}/shop/${opts.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: opts.name,
    description: opts.description ?? undefined,
    image: opts.image ? [opts.image] : undefined,
    url,
    brand: { "@type": "Brand", name: SITE_NAME },
    offers: {
      "@type": "Offer",
      price: (opts.priceCents / 100).toFixed(2),
      priceCurrency: opts.currency,
      availability: opts.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
      url,
      seller: { "@id": `${opts.siteUrl}/#organization` },
    },
  };
}
