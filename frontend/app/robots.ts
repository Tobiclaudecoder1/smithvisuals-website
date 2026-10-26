import type { MetadataRoute } from "next";
import { getSitemapConfig } from "@/lib/seo/sitemap-config";
import { resolveSiteUrl } from "@/lib/site-url";

// AI / LLM crawlers that respect robots.txt. We explicitly allow them so the
// site shows up in AI-generated answers and citations.
const AI_BOTS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "anthropic-ai",
  "Claude-Web",
  "ClaudeBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
  "Bytespider",
  "Amazonbot",
  "FacebookBot",
  "meta-externalagent",
  "Diffbot",
  "DuckAssistBot",
];

export default async function robots(): Promise<MetadataRoute.Robots> {
  // Basis-URL im Request aufloesen, nicht auf Modulebene: sonst friert
  // `next build` sie als statische Datei ein (.next/server/app/robots.txt.body)
  // und alle Instanzen aus demselben Image teilen sich eine fremde Domain.
  const [config, BASE_URL] = await Promise.all([getSitemapConfig(), resolveSiteUrl()]);

  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: config.robotsDisallow,
      },
      ...AI_BOTS.map((agent) => ({
        userAgent: agent,
        allow: "/",
        disallow: config.robotsDisallow,
      })),
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
