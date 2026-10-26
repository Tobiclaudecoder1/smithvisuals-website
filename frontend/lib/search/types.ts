export type SearchResultType = "page" | "blog";

export type SearchResult = {
  type: SearchResultType;
  title: string;
  /** Fertige Ziel-URL (pageRoute() für Seiten, /blog/<slug> für Beiträge). */
  url: string;
  /** Plaintext-Ausschnitt aus ts_headline — kein Markup, kein HTML. */
  snippet: string;
  rank: number;
};

export type SearchOptions = {
  limit?: number;
};
