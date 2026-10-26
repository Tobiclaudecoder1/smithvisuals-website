import Loading from "@/components/layout/loading";
import { asc, inArray } from "drizzle-orm";
import { db } from "@/lib/db/client";
import { pages as pagesTable, pageSeo } from "@/lib/db/schema/pages";
import { getAllLegalPages } from "@/lib/legal/repository";
import { toPageSeo } from "@/lib/seo/get-page-seo";
import { pageRoute } from "@/lib/admin/page-editor-data";
import { scoreSeo, seoScoreBadgeClass } from "@/lib/seo/score";
import type { PageSeo } from "@/lib/seo/types";
import { cn } from "@/lib/utils";
import {
  PAGE_TYPE_BUILDER,
  PAGE_TYPE_LANDING,
  PAGE_TYPE_SERVICE,
} from "@/lib/page-builder/page-types";
import { unstable_noStore as noStore } from "next/cache";
import Link from "next/link";
import { Suspense } from "react";
import { requireAdminAccess } from "@/lib/admin/require-admin";
import { isReservedSlug, normalizeBuilderSlug } from "@/lib/page-builder/reserved-slugs";
import { redirect } from "next/navigation";

export const metadata = { title: "Seiten | Admin" };

/**
 * Mini-Vorschau: echte Seite im iframe, auf Kartenbreite skaliert.
 * 4x-Fläche + scale(0.25) ≈ Desktop-Viewport; Screenshot-Service
 * erst wenn iframes zu träge werden. Klick-Overlay führt zum Editor.
 */
function PagePreview({ route, editHref }: { route: string; editHref: string }) {
  return (
    <div className="relative mb-4 aspect-[16/10] overflow-hidden rounded-lg border border-border bg-muted/30">
      <iframe
        src={route}
        title={`Vorschau ${route}`}
        loading="lazy"
        tabIndex={-1}
        aria-hidden
        scrolling="no"
        className="pointer-events-none absolute left-0 top-0 h-[400%] w-[400%] origin-top-left scale-[0.25] border-0"
      />
      <Link href={editHref} className="absolute inset-0" aria-label={`Seite ${route} bearbeiten`} />
    </div>
  );
}

function formatDate(value: string | Date | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (isNaN(date.getTime())) return "";
  return date.toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function AdminSeitenPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loading label="Seiten werden geladen..." animation="spinner" />
        </div>
      }
    >
      <AdminSeitenContent />
    </Suspense>
  );
}

async function AdminSeitenContent() {
  noStore();

  async function createPage(formData: FormData) {
    "use server";
    await requireAdminAccess();
    const title = String(formData.get("title") ?? "").trim();
    const slug = normalizeBuilderSlug(String(formData.get("slug") ?? ""));
    if (!title || !slug || slug.includes(".") || isReservedSlug(slug)) {
      throw new Error("Titel oder Slug ist ungültig.");
    }
    await db.insert(pagesTable).values({ title, slug, status: "draft", pageType: PAGE_TYPE_BUILDER });
    redirect(`/admin/pagebuilder/page/${slug}`);
  }

  const [pages, legalRows, seoRows] = await Promise.all([
    db
      .select({
        slug: pagesTable.slug,
        title: pagesTable.title,
        page_type: pagesTable.pageType,
        status: pagesTable.status,
        updated_at: pagesTable.updatedAt,
      })
      .from(pagesTable)
      .where(inArray(pagesTable.pageType, [PAGE_TYPE_BUILDER, PAGE_TYPE_LANDING, PAGE_TYPE_SERVICE]))
      .orderBy(asc(pagesTable.slug)),
    // legal_pages has no slug/title column — the route key IS the slug.
    getAllLegalPages(),
    db.select().from(pageSeo),
  ]);

  const legalPages = legalRows.map((row) => ({
    slug: row.key,
    title: row.title_de?.trim() || row.label,
    updated_at: row.updated_at,
  }));
  const seoByRoute = new Map<string, PageSeo>(
    seoRows.map(toPageSeo).map((e) => [e.route, e]),
  );

  // Startseite zuerst, Rest alphabetisch nach Titel
  const sorted = [...pages].sort((a, b) => {
    if (a.slug === "home") return -1;
    if (b.slug === "home") return 1;
    return (a.title ?? a.slug).localeCompare(b.title ?? b.slug, "de");
  });

  return (
    <main className="mx-auto w-full max-w-7xl px-6 py-10">
      <section className="rounded-md border border-border bg-card p-6">
        <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">
          Admin
        </p>
        <h1 className="mt-1 text-2xl font-semibold">Seiten</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Alle Seiten der Website. Auf „Bearbeiten“ klicken, um Texte und Bilder
          der Seite zu ändern.
        </p>
      </section>

      <form action={createPage} className="mt-6 grid gap-3 rounded-md border border-border bg-card p-5 sm:grid-cols-[1fr_1fr_auto]">
        <input name="title" required placeholder="Seitentitel" className="h-10 rounded-md border border-input bg-background px-3 text-sm" />
        <input name="slug" required placeholder="slug" className="h-10 rounded-md border border-input bg-background px-3 text-sm" />
        <button type="submit" className="h-10 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">Neue Seite</button>
      </form>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sorted.map((page) => {
          const route = pageRoute(page.page_type, page.slug);
          const isDraft = page.status === "draft";
          const seo = scoreSeo(seoByRoute.get(route) ?? null);
          return (
            <div
              key={page.slug}
              className="flex flex-col justify-between rounded-md border border-border bg-card p-5"
            >
              <div>
                <PagePreview route={route} editHref={`/admin/pagebuilder/page/${page.slug}`} />
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold">
                    {page.slug === "home" ? "Startseite" : page.title?.trim() || page.slug}
                  </h2>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {isDraft ? (
                      <span className="rounded-full border border-amber-400/50 bg-amber-50 px-2 py-0.5 text-[11px] text-amber-800 dark:bg-amber-900/20 dark:text-amber-300">
                        Entwurf
                      </span>
                    ) : null}
                    <Link
                      href={`/admin/seiten/${page.slug}?tab=seo`}
                      title="SEO bearbeiten"
                      className={cn(
                        "rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                        seoScoreBadgeClass(seo.score),
                      )}
                    >
                      SEO {seo.score}
                    </Link>
                  </div>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  <code>{route}</code>
                  {page.updated_at ? <> · geändert {formatDate(page.updated_at)}</> : null}
                </p>
              </div>
              <div className="mt-4 flex gap-2">
                <Link
                  href={`/admin/pagebuilder/page/${page.slug}`}
                  className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:opacity-90"
                >
                  Bearbeiten
                </Link>
                <a
                  href={route}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-8 items-center rounded-md border border-border px-3 text-xs hover:bg-accent"
                >
                  Ansehen
                </a>
              </div>
            </div>
          );
        })}

        {legalPages.map((page) => (
          <div
            key={page.slug}
            className="flex flex-col justify-between rounded-md border border-border bg-card p-5"
          >
            <div>
              <PagePreview route={`/${page.slug}`} editHref="/admin/legal" />
              <h2 className="text-base font-semibold">{page.title?.trim() || page.slug}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                <code>/{page.slug}</code>
                {page.updated_at ? <> · geändert {formatDate(page.updated_at)}</> : null}
              </p>
            </div>
            <div className="mt-4 flex gap-2">
              <Link
                href="/admin/legal"
                className="inline-flex h-8 items-center rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:opacity-90"
              >
                Bearbeiten
              </Link>
              <a
                href={`/${page.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center rounded-md border border-border px-3 text-xs hover:bg-accent"
              >
                Ansehen
              </a>
            </div>
          </div>
        ))}
      </section>
    </main>
  );
}
