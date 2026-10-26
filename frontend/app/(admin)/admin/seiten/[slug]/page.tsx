import { redirect } from "next/navigation";

type RouteProps = { params: Promise<{ slug: string }> };

/** Compatibility URL; all page content is edited in the document editor. */
export default async function LegacyPageEditorRedirect({ params }: RouteProps) {
  const { slug } = await params;
  redirect(`/admin/pagebuilder/page/${encodeURIComponent(slug)}`);
}
