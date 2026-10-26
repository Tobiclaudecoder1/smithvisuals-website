import Loading from "@/components/layout/loading";
import BuilderEditor from "@/components/pagebuilder/editor";
import {
  getAvailableBuilderComponents,
  getPageForEditorBySlug,
} from "@/lib/page-builder/get-page-for-editor";
import { isReservedSlug } from "@/lib/page-builder/reserved-slugs";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import { Suspense } from "react";

export const metadata = { title: "Seiten-Editor | Admin" };

type AdminPageEditorRouteProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ mode?: string }>;
};

export default function AdminPageEditorRoute(props: AdminPageEditorRouteProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Seiten-Editor wird geladen …" animation="spinner" />
        </div>
      }
    >
      <AdminPageEditorContent {...props} />
    </Suspense>
  );
}

async function AdminPageEditorContent({
  params,
  searchParams,
}: AdminPageEditorRouteProps) {
  noStore();

  const { slug } = await params;
  const { mode } = await searchParams;

  if (slug.includes(".")) {
    notFound();
  }

  if (isReservedSlug(slug)) {
    notFound();
  }

  const [pageData, availableComponents] = await Promise.all([
    getPageForEditorBySlug(slug),
    getAvailableBuilderComponents(),
  ]);

  if (!pageData) {
    notFound();
  }

  return (
    <BuilderEditor
      slug={slug}
      initialPage={pageData}
      availableComponents={availableComponents}
      mode={mode}
    />
  );
}
