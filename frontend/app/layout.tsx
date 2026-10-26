import type { Metadata, Viewport } from "next";
import { Inter, IBM_Plex_Mono, Source_Serif_4 } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { SITE_NAME } from "@/lib/brand-config";
import { STUDIO_DEFAULTS } from "@/lib/site/studio-content";
import { resolveSiteUrl } from "@/lib/site-url";
import { SiteInjectionHead, SiteInjectionBody } from "@/components/site-injection/site-injection-loader";
import { Suspense } from "react";
import { getLocale } from "@/lib/i18n/locale";
import { LOCALE_HTML_LANG, LOCALE_DIR, SKIP_TO_CONTENT_LABEL, LOCALE_OG_LOCALE, LOCALES } from "@/lib/i18n/config";
import { buildSiteThemeCss, getSiteTheme } from "@/lib/theme/site-theme";
import "./globals.css";

// ---------------------------------------------------------------------------
// Canonical base URL — aufgeloest in lib/brand-config.ts, an genau einer Stelle.
// ---------------------------------------------------------------------------

const TAGLINE = "Videografie & Fotografie aus Köln/Bonn";
const DESCRIPTION =
  `${SITE_NAME} – cineastische Imagefilme, Reels, Aftermovies und hochwertige Fotos für Unternehmen, Marken, Schulen und Akademien in Köln, Bonn und ganz NRW.`;

const KEYWORDS = ["Videograf Köln", "Videograf Bonn", "Imagefilm", "Reels", "Social Media Content", "Fotograf NRW", "Produktfotografie", "Aftermovie", "Drohnenaufnahmen"];

// Site-wide default metadata. Alles, was von der Basis-URL oder vom Locale
// abhaengt, wird in generateMetadata gesetzt — die URL steht erst im Request
// fest, damit ein geteiltes Image nicht fuer alle Kunden dieselbe Domain
// ausliefert.
const baseMetadata = (SITE_URL: string): Metadata => ({
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME} · ${TAGLINE}`,
    template: `%s · ${SITE_NAME}`,
  },
  description: DESCRIPTION,
  applicationName: SITE_NAME,
  generator: "Next.js",
  keywords: KEYWORDS,
  publisher: SITE_NAME,
  category: "Photography",
  referrer: "origin-when-cross-origin",
  alternates: {
    canonical: SITE_URL,
    languages: {
      "de-DE": SITE_URL,
    },
  },
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: SITE_NAME,
    title: `${SITE_NAME} · ${TAGLINE}`,
    description: DESCRIPTION,
    images: [
      {
        url: "/og-image.jpg",
        width: 1200,
        height: 630,
        alt: `${SITE_NAME} — ${TAGLINE}`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE_NAME} · ${TAGLINE}`,
    description: DESCRIPTION,
    images: ["/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
  icons: {
    icon: [
      { url: "/icon.png", type: "image/png", sizes: "32x32" },
      { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
      { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: ["/favicon.ico"],
  },
  manifest: "/manifest.webmanifest",
  other: {
    "theme-color": "#060709",
  },
});

export async function generateMetadata(): Promise<Metadata> {
  const [locale, siteUrl] = await Promise.all([getLocale(), resolveSiteUrl()]);
  const base = baseMetadata(siteUrl);
  return {
    ...base,
    openGraph: {
      ...base.openGraph,
      locale: LOCALE_OG_LOCALE[locale],
      alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => LOCALE_OG_LOCALE[l]),
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#060709" },
    { media: "(prefers-color-scheme: dark)", color: "#060709" },
  ],
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  colorScheme: "dark",
};

const inter = Inter({
  variable: "--font-body",
  display: "swap",
  subsets: ["latin"],
});

// Inter for display + body, IBM Plex Mono as the "data" utility face
// (eyebrows, dates, indices). The mono pairing is the type signature.
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  display: "swap",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

// Source Serif 4 as the "statesmanlike" display face — used for the landing
// headline so the page reads as civic/institutional rather than technical.
const sourceSerif = Source_Serif_4({
  variable: "--font-source-serif",
  display: "swap",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
});

// ---------------------------------------------------------------------------
// JSON-LD — site-wide Organization + WebSite. Per-page schemas live in the
// individual route components.
// ---------------------------------------------------------------------------
const organizationLd = (SITE_URL: string) => ({
  "@context": "https://schema.org",
  "@type": ["Organization", "ProfessionalService"],
  "@id": `${SITE_URL}/#organization`,
  name: SITE_NAME,
  alternateName: `${SITE_NAME} · ${TAGLINE}`,
  founder: { "@type": "Person", name: STUDIO_DEFAULTS.owner },
  email: STUDIO_DEFAULTS.email,
  telephone: STUDIO_DEFAULTS.phone,
  address: {
    "@type": "PostalAddress",
    streetAddress: STUDIO_DEFAULTS.street,
    postalCode: STUDIO_DEFAULTS.city.split(" ")[0],
    addressLocality: STUDIO_DEFAULTS.city.split(" ").slice(1).join(" "),
    addressCountry: "DE",
  },
  areaServed: ["Köln", "Bonn", "Rhein-Sieg-Kreis", "Nordrhein-Westfalen"],
  sameAs: [STUDIO_DEFAULTS.instagramHref, STUDIO_DEFAULTS.linkedinHref].filter(Boolean),
  url: SITE_URL,
  logo: {
    "@type": "ImageObject",
    url: `${SITE_URL}/icon-512.png`,
    width: 512,
    height: 512,
  },
  image: `${SITE_URL}/og-image.jpg`,
  slogan: TAGLINE,
  description: DESCRIPTION,
  knowsAbout: KEYWORDS,
  knowsLanguage: ["de"],
});

function safeJsonForScript(value: unknown): string {
  // Same escape policy as lib/seo/json-ld.tsx — keep in lockstep.
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

const websiteLd = (SITE_URL: string) => ({
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  url: SITE_URL,
  name: SITE_NAME,
  description: DESCRIPTION,
  inLanguage: "de-DE",
  publisher: { "@id": `${SITE_URL}/#organization` },
});

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  // Layout ist bereits dynamisch (getLocale liest Cookies), der Read kostet
  // also keine Statik. Die Selektoren sind spezifischer als die Defaults in
  // globals.css, die Reihenfolge im <head> spielt also keine Rolle.
  const siteTheme = await getSiteTheme();
  // JSON-LD traegt absolute URLs, die Basis kommt also auch hier aus dem
  // Request und nicht aus einer Build-Konstante.
  const siteUrl = await resolveSiteUrl();
  const siteThemeCss = buildSiteThemeCss(siteTheme);
  // "system" heißt: kein erzwungenes Theme, next-themes folgt der
  // OS-Einstellung. Bei "light"/"dark" wird genau diese Haelfte festgenagelt.
  const followSystem = siteTheme.mode === "system";
  return (
    <html lang={LOCALE_HTML_LANG[locale]} dir={LOCALE_DIR[locale]} suppressHydrationWarning>
      <head>
        <Suspense fallback={null}>
          <SiteInjectionHead />
        </Suspense>
        {/* JSON-LD structured data — plain <script> is the App Router-recommended
            approach (next/script with beforeInteractive is not meant for this and
            warns about non-executing script tags). */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonForScript(organizationLd(siteUrl)) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonForScript(websiteLd(siteUrl)) }}
        />
        {/* Seitenweites Theme aus /admin/settings/theme. Werte sind durch
            sanitizeStyleProps() gelaufen (kein `;`, `}` oder `<`). */}
        {siteThemeCss ? <style dangerouslySetInnerHTML={{ __html: siteThemeCss }} /> : null}
      </head>
      <body className={`${inter.variable} ${plexMono.variable} ${sourceSerif.variable} antialiased`}>
        <a href="#main-content" className="skip-link">
          {SKIP_TO_CONTENT_LABEL[locale]}
        </a>
        <ThemeProvider
          attribute="class"
          defaultTheme={followSystem ? "system" : siteTheme.mode}
          forcedTheme={followSystem ? undefined : siteTheme.mode}
          enableSystem={followSystem}
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
        <Suspense fallback={null}>
          <SiteInjectionBody />
        </Suspense>
      </body>
    </html>
  );
}
