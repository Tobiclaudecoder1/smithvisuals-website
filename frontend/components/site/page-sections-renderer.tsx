import type { ReactNode } from "react";
import { OrderedSections } from "@/components/site/ordered-sections";
import { getBuilderExtras } from "@/lib/site/builder-extras";

/**
 * OrderedSections + optionale Page-Builder-Sektionen aus der DB.
 * Code-Seiten rendern hierüber, damit im Admin/Live-Editor zusätzliche
 * Builder-Sektionen eingefügt, sortiert und ausgeblendet werden können.
 * Neue Builder-Sektionen hängen per Default hinten an; die Position steuert
 * widgetOrder wie bei allen anderen Abschnitten.
 */
export default async function PageSectionsRenderer({
  slug,
  pageProps,
  defaultOrder,
  sections,
}: {
  slug: string;
  pageProps: Record<string, unknown>;
  defaultOrder: string[];
  sections: Record<string, ReactNode>;
}) {
  const extras = await getBuilderExtras(slug);
  const merged = { ...sections, ...extras.nodes };
  const order = [
    ...defaultOrder,
    ...extras.defs.map((d) => d.key).filter((k) => !defaultOrder.includes(k)),
  ];
  return <OrderedSections pageProps={pageProps} defaultOrder={order} sections={merged} />;
}
