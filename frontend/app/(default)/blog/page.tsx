import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getModuleConfig } from "@/lib/modules/module-store";
import { buildMetadata, getPageSeo } from "@/lib/seo/get-page-seo";
import { CreditedImage } from "@/components/media/credited-image";
import { getPublishedPosts } from "@/lib/blog/repository";
import { getServerI18n } from "@/lib/i18n/server";
import { LOCALE_HTML_LANG } from "@/lib/i18n/config";

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getPageSeo("/blog");
  return await buildMetadata(seo, {
    route: "/blog",
    keywords: ["Aktuelles", "Blog", "News"],
    fallback: {
      title: "Aktuelles",
      description: "Beiträge und Neuigkeiten.",
    },
  });
}

function formatDate(iso: string | null, intlLocale: string): string {
  if (!iso) return "";
  try {
    return new Intl.DateTimeFormat(intlLocale, { day: "2-digit", month: "long", year: "numeric" }).format(
      new Date(iso),
    );
  } catch {
    return "";
  }
}

export default async function BlogPage() {
  // Modul aus -> die Route existiert nicht (kein 403, siehe /booking).
  if (!(await getModuleConfig()).blog) notFound();

  const [posts, { locale, t }] = await Promise.all([getPublishedPosts(), getServerI18n()]);
  const ui = t.siteUi.blog;
  const intlLocale = LOCALE_HTML_LANG[locale];

  return (
    <div className="bg-background">
      <section className="border-b border-border">
        <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-accent-ink">{ui.eyebrow}</p>
          <h1 className="mt-4 text-4xl font-extrabold tracking-tight text-primary sm:text-5xl">
            {ui.heading}
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-foreground/75">
            {ui.lead}
          </p>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6">
        {posts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-secondary/30 p-12 text-center">
            <p className="font-mono text-xs uppercase tracking-wider text-accent-ink">{ui.eyebrow}</p>
            <p className="mt-3 text-foreground/70">{ui.empty}</p>
          </div>
        ) : (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                href={`/blog/${post.slug}`}
                className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card hover:-translate-y-1 hover:border-accent/40 hover:shadow-md transition-[transform,box-shadow,border-color] duration-300 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
              >
                {post.cover_image_url ? (
                  <CreditedImage
                    src={post.cover_image_url}
                    alt={post.title}
                    fill
                    creditMode="hidden"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none"
                    wrapperClassName="relative aspect-[16/9] w-full bg-secondary"
                  />
                ) : (
                  <div className="aspect-[16/9] w-full bg-gradient-to-br from-secondary to-accent/20" />
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="font-mono text-xs text-muted-foreground">
                    {formatDate(post.published_at, intlLocale)}
                    {post.reading_time_minutes ? ` · ${post.reading_time_minutes} ${ui.minShort}` : ""}
                  </div>
                  <h2 className="mt-2 text-lg font-bold text-primary group-hover:text-accent-ink">{post.title}</h2>
                  {post.excerpt ? (
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-foreground/70">{post.excerpt}</p>
                  ) : null}
                  <span className="mt-4 inline-flex items-center gap-1 font-mono text-xs font-semibold uppercase tracking-wider text-accent-ink">
                    {ui.readMore}{" "}
                    <span aria-hidden className="transition-transform group-hover:translate-x-1 motion-reduce:transform-none">→</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
