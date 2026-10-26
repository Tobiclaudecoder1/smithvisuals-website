import ComponentsTable from "@/components/admin/components/components-table";
import Loading from "@/components/layout/loading";
import { desc } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { components as componentsTable } from "@/lib/db/schema/components";
import { isLegacyDbHtmlPath } from "@/lib/page-builder/legacy-component-path";
import { unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";

export const metadata = { title: "Komponenten | Admin" };

export default function AdminComponentsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Komponenten werden geladen …" animation="spinner" />
        </div>
      }
    >
      <AdminComponentsContent />
    </Suspense>
  );
}

async function AdminComponentsContent() {
  noStore();

  const components = await db
    .select({
      id: componentsTable.id,
      key: componentsTable.key,
      name: componentsTable.name,
      renderMode: componentsTable.renderMode,
      path: componentsTable.path,
      isActive: componentsTable.isActive,
    })
    .from(componentsTable)
    .orderBy(desc(componentsTable.updatedAt));

  const tableRows = components.map((component) => {
    const rawRenderMode =
      typeof component.renderMode === "string"
        ? component.renderMode.trim().toLowerCase()
        : null;

    let renderMode: "registry" | "html" | "invalid" | "legacy_inferred";
    let renderModeSource: "db" | "inferred";

    if (rawRenderMode === "registry" || rawRenderMode === "html") {
      renderMode = rawRenderMode;
      renderModeSource = "db";
    } else if (rawRenderMode && rawRenderMode.length > 0) {
      renderMode = "invalid";
      renderModeSource = "db";
    } else {
      const inferredHtml =
        component.path === null ||
        isLegacyDbHtmlPath(component.path) ||
        component.path?.startsWith("@/components/pagebuilder/generated/");
      renderMode = inferredHtml ? "html" : "registry";
      renderModeSource = "inferred";
    }

    return {
      id: component.id,
      key: component.key ?? "",
      name: component.name ?? component.key ?? "",
      renderMode,
      renderModeSource,
      renderModeRaw: rawRenderMode,
      active: component.isActive !== false,
    };
  });

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Komponenten-Editor</h1>
          <p className="text-sm text-muted-foreground">
            Verwalte registrierte Komponenten und HTML-Templates.
          </p>
        </div>
        <Link
          href="/admin/components/new"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          Neue Komponente
        </Link>
      </div>

      <ComponentsTable rows={tableRows} />
    </main>
  );
}
