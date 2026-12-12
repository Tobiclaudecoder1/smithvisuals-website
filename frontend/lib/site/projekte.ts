import { getPageDefaults } from "@/lib/page-builder/props-store";
import { mergeContent } from "./merge-content";
import type { PortfolioContent } from "./home/portfolio";
import { PROJEKTE_UEBERSICHT_DEFAULTS } from "./projekte-uebersicht";
import {
  PROJEKTE_DEFAULTS,
  emptyBlock,
  emptyMedia,
  type BlockType,
  type GalleryVariant,
  type ProjectBlock,
  type ProjectMedia,
  type ProjectPage,
  type ProjekteContent,
} from "./projekte-content";

const BLOCK_TYPES: BlockType[] = ["film", "steps", "gallery", "photos", "grid", "feature", "quote", "credit"];
const VARIANTS: GalleryVariant[] = ["photos", "films", "reels"];

type Raw = Record<string, unknown>;
const obj = (v: unknown): Raw => (v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {});
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const strList = (v: unknown): string[] => arr(v).filter((s): s is string => typeof s === "string" && s.trim() !== "");

function normalizeMedia(raw: unknown): ProjectMedia {
  const m = obj(raw);
  return emptyMedia({
    title: str(m.title),
    desc: str(m.desc),
    caption: str(m.caption),
    image: str(m.image),
    alt: str(m.alt),
    video: str(m.video),
    poster: str(m.poster),
    playLabel: str(m.playLabel),
    duration: str(m.duration),
    position: str(m.position),
  });
}

const hasMedia = (m: ProjectMedia) => !!(m.image || m.video);

function normalizeBlock(raw: unknown): ProjectBlock | null {
  const b = obj(raw);
  const type = BLOCK_TYPES.find((t) => t === b.type);
  if (!type) return null;
  return emptyBlock({
    type,
    eyebrow: str(b.eyebrow),
    heading: str(b.heading),
    text: str(b.text),
    list: strList(b.list),
    meta: str(b.meta),
    layout: b.layout === "portrait" ? "portrait" : "wide",
    video: str(b.video),
    poster: str(b.poster),
    playLabel: str(b.playLabel),
    duration: str(b.duration),
    steps: arr(b.steps)
      .map((s) => ({ title: str(obj(s).title), text: str(obj(s).text) }))
      .filter((s) => s.title || s.text),
    variant: VARIANTS.find((v) => v === b.variant) ?? "photos",
    groups: arr(b.groups).map((g) => ({
      label: str(obj(g).label),
      items: arr(obj(g).items).map(normalizeMedia).filter(hasMedia),
    })),
    items: arr(b.items).map(normalizeMedia).filter(hasMedia),
    quote: str(b.quote),
    author: str(b.author),
  });
}

/**
 * Eine Projektseite aus dem Editor in die Form bringen, die die Seite liest.
 * Gespeicherte Listen ersetzen den Default komplett (mergeContent); fehlende
 * Felder neu angelegter Einträge werden hier aufgefüllt.
 */
function normalizeProject(raw: unknown): ProjectPage | null {
  const p = obj(raw);
  const slug = str(p.slug).trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  const title = str(p.title).trim();
  if (!slug || !title) return null;
  const cta = obj(p.cta);
  return {
    slug,
    title,
    lead: str(p.lead),
    metaTitle: str(p.metaTitle),
    metaDescription: str(p.metaDescription),
    facts: arr(p.facts)
      .map((f) => ({ label: str(obj(f).label), value: str(obj(f).value) }))
      .filter((f) => f.label && f.value),
    blocks: arr(p.blocks).map(normalizeBlock).filter((b): b is ProjectBlock => !!b),
    cta: { title: str(cta.title), text: str(cta.text), label: str(cta.label), href: str(cta.href) },
  };
}

export async function getProjekte(): Promise<ProjekteContent> {
  const { props } = await getPageDefaults("projekte");
  const merged = mergeContent(PROJEKTE_DEFAULTS, props ?? {});
  const seen = new Set<string>();
  const projects = merged.projects
    .map(normalizeProject)
    .filter((p): p is ProjectPage => {
      if (!p || seen.has(p.slug)) return false;
      seen.add(p.slug);
      return true;
    });
  return { projects };
}

/** Karten der Übersichtsseite /projekte (Gruppe `uebersicht` der Seite „projekte"). */
export async function getProjekteUebersicht(): Promise<{ content: PortfolioContent; pageProps: Record<string, unknown> }> {
  const { props } = await getPageDefaults("projekte");
  const pageProps = (props ?? {}) as Record<string, unknown>;
  return { content: mergeContent(PROJEKTE_UEBERSICHT_DEFAULTS, pageProps.uebersicht), pageProps };
}

export async function getProjekt(slug: string): Promise<ProjectPage | null> {
  const { projects } = await getProjekte();
  return projects.find((p) => p.slug === slug) ?? null;
}
