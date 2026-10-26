import type { PageSeo } from "@/lib/seo/types";

// ---------------------------------------------------------------------------
// SEO-Scoring (0–100) — pure Funktion, server- und clientseitig nutzbar.
// Overview-Badges (/admin/seiten) + Live-Score im SEO-Tab.
// ---------------------------------------------------------------------------

export type SeoCheck = { label: string; pass: boolean; weight: number };

export type SeoScore = {
  score: number; // 0–100
  checks: SeoCheck[];
  hasEntry: boolean;
};

export function scoreSeo(entry: Partial<PageSeo> | null | undefined): SeoScore {
  const title = (entry?.meta_title ?? "").trim();
  const desc = (entry?.meta_description ?? "").trim();
  const kw = (entry?.focus_keyword ?? "").trim().toLowerCase();

  const checks: SeoCheck[] = [
    { label: "Meta-Title vorhanden", pass: title.length > 0, weight: 15 },
    { label: "Title-Länge OK (30–60 Zeichen)", pass: title.length >= 30 && title.length <= 60, weight: 10 },
    { label: "Meta-Description vorhanden", pass: desc.length > 0, weight: 15 },
    { label: "Description-Länge OK (70–160 Zeichen)", pass: desc.length >= 70 && desc.length <= 160, weight: 10 },
    { label: "Fokus-Keyword gesetzt", pass: kw.length > 0, weight: 10 },
    { label: "Keyword im Title", pass: kw.length > 0 && title.toLowerCase().includes(kw), weight: 10 },
    { label: "Keyword in Description", pass: kw.length > 0 && desc.toLowerCase().includes(kw), weight: 10 },
    { label: "OG-Bild gesetzt", pass: Boolean(entry?.og_image_url), weight: 10 },
    { label: "Canonical-URL gesetzt", pass: Boolean(entry?.canonical_url), weight: 5 },
    { label: "Seite indexierbar (kein noindex)", pass: entry?.no_index !== true, weight: 5 },
  ];

  const score = checks.reduce((sum, c) => sum + (c.pass ? c.weight : 0), 0);
  return { score, checks, hasEntry: Boolean(entry) };
}

/** Tailwind-Klassen für das Score-Badge. */
export function seoScoreBadgeClass(score: number): string {
  if (score >= 80) return "border-green-500/40 bg-green-500/10 text-green-700 dark:text-green-400";
  if (score >= 50) return "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400";
  return "border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-400";
}
