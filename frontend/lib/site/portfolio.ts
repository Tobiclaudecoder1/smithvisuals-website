import { getPageDefaults } from "@/lib/page-builder/props-store";
import { mergeContent } from "./merge-content";
import { PORTFOLIO_DEFAULTS, type PortfolioContent, type Project, type ProjectMedia } from "./portfolio-content";

const str = (v: unknown, fallback = ""): string => (typeof v === "string" ? v : fallback);
const strList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((s): s is string => typeof s === "string" && s.trim() !== "") : []);

function normalizeMedia(raw: unknown): ProjectMedia | null {
  if (!raw || typeof raw !== "object") return null;
  const m = raw as Record<string, unknown>;
  const src = str(m.src).trim();
  if (!src) return null;
  return {
    kind: m.kind === "image" ? "image" : "video",
    src,
    poster: str(m.poster) || undefined,
    preview: str(m.preview) || undefined,
    format: m.format === "vertical" ? "vertical" : "landscape",
    title: str(m.title) || undefined,
    alt: str(m.alt) || undefined,
  };
}

/**
 * Ein Projekt aus dem Editor in die Form bringen, die die Seiten lesen. Im
 * Admin neu angelegte Einträge haben nur die Felder, die jemand ausgefüllt hat
 * — fehlende werden hier aufgefüllt statt in jeder Komponente geprüft.
 */
function normalizeProject(raw: unknown): Project | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Record<string, unknown>;
  const slug = str(p.slug).trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  const title = str(p.title).trim();
  if (!slug || !title) return null;
  const media = (Array.isArray(p.media) ? p.media : []).map(normalizeMedia).filter((m): m is ProjectMedia => !!m);
  const firstVideo = media.find((m) => m.kind === "video");
  return {
    slug,
    title,
    client: str(p.client),
    category: str(p.category),
    discipline: p.discipline === "foto" ? "foto" : "video",
    year: str(p.year),
    tagline: str(p.tagline),
    summary: str(p.summary),
    services: strList(p.services),
    instagramHandle: str(p.instagramHandle) || undefined,
    instagramHref: str(p.instagramHref) || undefined,
    websiteHref: str(p.websiteHref) || undefined,
    cover: str(p.cover) || firstVideo?.poster || media[0]?.src || "/media/showreel/showreel.webp",
    coverPreview: str(p.coverPreview) || undefined,
    featured: p.featured === true,
    media,
  };
}

export async function getPortfolio(): Promise<PortfolioContent> {
  const { props } = await getPageDefaults("portfolio");
  const merged = mergeContent(PORTFOLIO_DEFAULTS, props ?? {});
  const seen = new Set<string>();
  const projects = merged.projects
    .map(normalizeProject)
    .filter((p): p is Project => !!p && !seen.has(p.slug) && !!seen.add(p.slug));
  return { ...merged, projects };
}
