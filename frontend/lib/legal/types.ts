export type LegalPage = {
  id: number;
  key: string;
  label: string;
  title_de: string;
  title_en: string;
  content_de: string;
  content_en: string;
  is_active_de: boolean;
  is_active_en: boolean;
  updated_at: string;
};

/** Route mapping: slug → { key, lang } */
export type LegalRouteInfo = {
  key: string;
  lang: "de" | "en";
};

/** All legal page route slugs with their DB key and language */
export const LEGAL_ROUTES: Record<string, LegalRouteInfo> = {
  // German routes
  impressum: { key: "impressum", lang: "de" },
  datenschutz: { key: "datenschutz", lang: "de" },
  nutzungsbedingungen: { key: "nutzungsbedingungen", lang: "de" },
  agb: { key: "agb", lang: "de" },
  // English routes
  imprint: { key: "impressum", lang: "en" },
  "privacy-policy": { key: "datenschutz", lang: "en" },
  "terms-of-use": { key: "nutzungsbedingungen", lang: "en" },
  "terms-and-conditions": { key: "agb", lang: "en" },
};

export const LEGAL_PAGE_KEYS = ["impressum", "datenschutz", "nutzungsbedingungen", "agb"] as const;
export type LegalPageKey = (typeof LEGAL_PAGE_KEYS)[number];
