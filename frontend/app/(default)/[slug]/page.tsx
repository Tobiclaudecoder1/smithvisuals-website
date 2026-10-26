import BuilderPageView from "@/components/pagebuilder/view";
import { getPublishedPageBySlug } from "@/lib/page-builder/get-page-by-slug";
import { isReservedSlug } from "@/lib/page-builder/reserved-slugs";
import { getPageSeo, buildMetadata } from "@/lib/seo/get-page-seo";
import { SITE_NAME } from "@/lib/brand-config";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

type SlugPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: SlugPageProps): Promise<Metadata> {
  const { slug } = await params;
  const [seo, page] = await Promise.all([
    getPageSeo(`/${slug}`),
    getPublishedPageBySlug(slug),
  ]);
  return await buildMetadata(seo, {
    route: `/${slug}`,
    title: page?.title ? `${page.title} · ${SITE_NAME}` : undefined,
  });
}

export default async function SlugPage({ params }: SlugPageProps) {
  const { slug } = await params;

  if (slug.includes(".")) {
    notFound();
  }

  if (isReservedSlug(slug)) {
    notFound();
  }

  const page = await getPublishedPageBySlug(slug);

  if (!page) {
    notFound();
  }

  return <BuilderPageView page={page} />;
}
