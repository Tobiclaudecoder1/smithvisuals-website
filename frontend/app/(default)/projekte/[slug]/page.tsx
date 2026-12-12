import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProjectPageView } from "@/components/sv/projekt/project-page";
import { PROJEKTE_DEFAULTS } from "@/lib/site/projekte-content";
import { getProjekt } from "@/lib/site/projekte";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";

type Params = { params: Promise<{ slug: string }> };

// Die Projektseiten kommen aus der Seite „projekte“. Im Admin neu angelegte
// Einträge werden beim ersten Aufruf gerendert (dynamicParams ist Standard).
export function generateStaticParams() {
  return PROJEKTE_DEFAULTS.projects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjekt(slug);
  if (!project) return {};
  const route = `/projekte/${project.slug}`;
  const seo = await getPageSeo(route);
  const cover =
    project.blocks.find((b) => b.poster)?.poster ||
    project.blocks.flatMap((b) => [...b.items, ...b.groups.flatMap((g) => g.items)]).find((m) => m.poster || m.image)?.poster ||
    project.blocks.flatMap((b) => b.items).find((m) => m.image)?.image ||
    "";
  const metadata = await buildMetadata(seo, {
    route,
    fallback: {
      title: project.metaTitle || project.title,
      description: (project.metaDescription || project.lead).slice(0, 158),
    },
  });
  return cover ? { ...metadata, openGraph: { ...metadata.openGraph, images: [{ url: cover, alt: project.title }] } } : metadata;
}

export default async function ProjektPage({ params }: Params) {
  const { slug } = await params;
  const project = await getProjekt(slug);
  if (!project) notFound();
  return <ProjectPageView project={project} />;
}
