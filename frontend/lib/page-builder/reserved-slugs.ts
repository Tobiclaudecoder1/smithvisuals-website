export const RESERVED_SLUGS = [
  // Admin
  "admin",
  // Auth
  "auth",
  "login",
  "logout",
  "sign-up",
  "sign-up-success",
  "forgot-password",
  "update-password",
  // Hardcoded public pages
  "about",
  "about-me",
  "agb",
  "blog",
  "booking",
  "contact",
  "contact-tickets",
  "datenschutz",
  "impressum",
  "kategorien",
  "kontakt",
  "leistungen",
  "maintenance",
  "portfolio",
  "prices",
  "programm",
  "quiz",
  "services",
  "stadtteile",
  "termine",
  "events",
  "faq",
  "projekte",
  "testimonials",
  "ueber-mich",
  "shop",
  // Legal pages
  "nutzungsbedingungen",
  "privacy-policy",
  "terms-and-conditions",
  "terms-of-use",
  "imprint",
  // Protected / system
  "protected",
  "api",
  "error",
  "_next",
  "sw.js",
  "manifest.webmanifest",
  "robots.txt",
  "sitemap.xml",
] as const;

export function normalizeBuilderSlug(input: string) {
  return input.trim().toLowerCase().replace(/\s+/g, "-");
}

export function isReservedSlug(input: string) {
  const normalized = normalizeBuilderSlug(input);
  return RESERVED_SLUGS.includes(normalized as (typeof RESERVED_SLUGS)[number]);
}
