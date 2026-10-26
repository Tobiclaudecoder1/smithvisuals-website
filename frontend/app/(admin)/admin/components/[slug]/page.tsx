import { requireAdminAccess } from "@/lib/admin/require-admin";
import PropsEditorPanel from "@/components/admin/props/props-editor-panel";
import { patchSchemaFromValues } from "@/lib/page-builder/props-schema";
import { resolveComponentSchema } from "@/lib/site/schemas";
import { normalizeJsonObject } from "@/lib/page-builder/props-helpers";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { components as componentsTable } from "@/lib/db/schema/components";
import { revalidateBuilderRoutes } from "@/lib/page-builder/cache";
import { normalizeBuilderSlug } from "@/lib/page-builder/reserved-slugs";
import { unstable_noStore as noStore } from "next/cache";
import { notFound } from "next/navigation";
import Link from "next/link";

export const metadata = { title: "Komponente bearbeiten | Admin" };

type AdminComponentEditPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function AdminComponentEditPage({
  params,
}: AdminComponentEditPageProps) {
  noStore();

  const { slug } = await params;
  const key = normalizeBuilderSlug(slug);

  let data:
    | {
        id: number;
        key: string | null;
        name: string | null;
        path: string | null;
        default_props: unknown;
        props_schema: unknown;
        updated_at: Date;
      }
    | undefined;
  try {
    [data] = await db
      .select({
        id: componentsTable.id,
        key: componentsTable.key,
        name: componentsTable.name,
        path: componentsTable.path,
        default_props: componentsTable.defaultProps,
        props_schema: componentsTable.propsSchema,
        updated_at: componentsTable.updatedAt,
      })
      .from(componentsTable)
      .where(eq(componentsTable.key, key))
      .limit(1);
  } catch (err) {
    console.error("Failed to load component:", err);
    notFound();
  }

  if (!data?.key) notFound();

  const defaultProps = normalizeJsonObject(data.default_props);
  const base = resolveComponentSchema(data.key, data.props_schema, defaultProps);
  const schema = patchSchemaFromValues(base, defaultProps);

  const item = {
    id: data.id,
    key: data.key,
    label: data.name ?? data.key,
    defaultProps,
    schema,
    updatedAt: data.updated_at.toISOString(),
    previewUrl: `/preview/component/${data.key}`,
  };

  async function handleSave(
    itemKey: string,
    props: Record<string, unknown>,
  ): Promise<{ error: string | null }> {
    "use server";
    await requireAdminAccess();

    try {
      await db
        .update(componentsTable)
        .set({ defaultProps: props })
        .where(eq(componentsTable.key, itemKey));

      revalidateBuilderRoutes();
      return { error: null };
    } catch (err) {
      return { error: err instanceof Error ? err.message : "Unknown error." };
    }
  }

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <section className="rounded-md border border-border bg-card p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
              Admin · Components
            </p>
            <h1 className="mt-1 text-2xl font-semibold">
              {data.name ?? data.key}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              <code className="text-xs">{data.key}</code>
              {data.path ? (
                <> · <code className="text-xs">{data.path}</code></>
              ) : null}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href={`/preview/component/${data.key}`}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-md border border-border px-3 py-2 text-sm hover:bg-accent"
            >
              Open Preview
            </a>
            <Link
              href="/admin/components"
              className="rounded-md border border-border px-3 py-2 text-sm hover:bg-accent"
            >
              Back to Components
            </Link>
          </div>
        </div>
      </section>

      <section className="mt-6 rounded-md border border-border bg-card p-4">
        <p className="mb-1 text-sm font-medium">Default Props</p>
        <p className="text-xs text-muted-foreground">
          Edit this component&apos;s default props. Changes are written directly to{" "}
          <code>components.default_props</code>.
        </p>
      </section>

      <section className="mt-4 h-[calc(100vh-22rem)] min-h-96">
        <PropsEditorPanel
          items={[item]}
          saveAction={handleSave}
          listLabel="Component"
        />
      </section>
    </main>
  );
}
