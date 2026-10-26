import { getSetting, setSetting } from "@/lib/settings/settings-store";

export type SitemapConfig = {
  /** Extra paths to exclude from sitemap (in addition to noIndex pages) */
  excludePaths: string[];
  /** Extra disallow paths for robots.txt */
  robotsDisallow: string[];
  /** Whether to include blog posts */
  includeBlog: boolean;
  /** Whether to include service pages */
  includeServices: boolean;
  /** Whether to include builder pages */
  includeBuilderPages: boolean;
  /** Default changeFrequency for dynamic pages */
  defaultChangeFreq: "daily" | "weekly" | "monthly";
};

const DEFAULT_CONFIG: SitemapConfig = {
  excludePaths: [],
  robotsDisallow: ["/admin/", "/api/", "/auth/"],
  includeBlog: true,
  includeServices: true,
  includeBuilderPages: true,
  defaultChangeFreq: "weekly",
};

const SETTING_KEY = "sitemap_config";

export async function getSitemapConfig(): Promise<SitemapConfig> {
  // Faellt auf die Defaults zurueck, wenn die Datenbank nicht antwortet — wie
  // jeder andere *-store hier auch. Ohne das war `/robots.txt` die einzige
  // Route, die einen DB-Ausfall nach oben durchreicht: sie wird STATISCH
  // vorgerendert, und der Wurf riss den kompletten `next build` ab
  // ("Export encountered an error on /robots.txt/route"). Genau das machte das
  // Docker-Image unbaubar, denn beim Bauen gibt es keine Datenbank. Zur
  // Laufzeit war es dieselbe Falle in klein: ein DB-Aussetzer ergab 500 auf
  // robots.txt, waehrend jede andere Oberflaeche sauber degradiert.
  let value: Partial<SitemapConfig> | string | null = null;
  try {
    value = await getSetting<Partial<SitemapConfig> | string>(SETTING_KEY);
  } catch (err) {
    console.error("[sitemap-config] read failed, using defaults:", err);
    return { ...DEFAULT_CONFIG };
  }
  if (!value) return { ...DEFAULT_CONFIG };

  try {
    // Legacy rows stored the config as a JSON *string* inside the jsonb column.
    const raw = typeof value === "string" ? JSON.parse(value) : value;
    return { ...DEFAULT_CONFIG, ...raw };
  } catch (err) {
    // Kaputtes JSON in der Zeile darf robots.txt nicht abschiessen.
    console.error("[sitemap-config] unparsable row, using defaults:", err);
    return { ...DEFAULT_CONFIG };
  }
}

export async function saveSitemapConfig(config: SitemapConfig): Promise<{ error: string | null }> {
  return setSetting(SETTING_KEY, config);
}
