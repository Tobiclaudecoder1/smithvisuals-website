import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { components as componentsTable } from "@/lib/db/schema/components";
import ComponentPreviewLive from "@/components/admin/preview/component-preview-live";
import { getDefaultPropsForBuilderComponent } from "@/components/pagebuilder/shared/component-registry";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { connection } from "next/server";

export const metadata = { title: "Komponenten-Vorschau | Admin" };

export default async function ComponentPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  await connection();

  // AUTHZ: hier, nicht im (admin)-Layout. Das Layout redirected zwar auch, aber
  // erst nachdem diese Seite ihre DB-Props schon in die RSC-Payload gestreamt
  // hat — anonym war components.default_props damit lesbar. Der Guard muss vor
  // dem Read stehen, in derselben Komponente.
  await requireAdminAccess();

  const { slug } = await params;

  // Try DB first; fall back to registry defaults if no DB entry
  let initialProps: Record<string, unknown> = {};
  try {
    const [row] = await db
      .select({ defaultProps: componentsTable.defaultProps })
      .from(componentsTable)
      .where(eq(componentsTable.key, slug))
      .limit(1);
    const stored = row?.defaultProps as Record<string, unknown> | undefined;
    initialProps =
      stored && Object.keys(stored).length > 0
        ? stored
        : getDefaultPropsForBuilderComponent(slug);
  } catch (err) {
    console.error(`[preview/component/${slug}] DB read failed, using registry defaults:`, err);
    initialProps = getDefaultPropsForBuilderComponent(slug);
  }

  return (
    <ComponentPreviewLive
      componentKey={slug}
      initialProps={initialProps}
    />
  );
}
