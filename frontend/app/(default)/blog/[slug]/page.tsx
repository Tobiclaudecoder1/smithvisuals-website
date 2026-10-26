import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getModuleConfig } from "@/lib/modules/module-store";
import { getPublishedPostBySlug } from "@/lib/blog/repository";
import { renderMarkdown } from "@/lib/blog/render-markdown";
import { ReadingProgress } from "@/components/site/reading-progress";
import { CreditedImage } from "@/components/media/credited-image";
import { getServerI18n } from "@/lib/i18n/server";
import { LOCALE_HTML_LANG } from "@/lib/i18n/config";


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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPostBySlug(slug);
  if (!post) return { title: "Beitrag nicht gefunden" };
  return {
    title: post.meta_title || post.title,
    description: post.meta_description || post.excerpt || undefined,
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: post.cover_image_url
      ? { images: [{ url: post.cover_image_url }], title: post.title }
      : { title: post.title },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  if (!(await getModuleConfig()).blog) notFound();

  const { slug } = await params;
  const [post, { locale, t }] = await Promise.all([
    getPublishedPostBySlug(slug),
    getServerI18n(),
  ]);
  if (!post) notFound();
  const ui = t.siteUi.blog;
  const intlLocale = LOCALE_HTML_LANG[locale];

  const html = renderMarkdown(post.content);

  return (
    <div className="bg-background">
      <ReadingProgress targetId="blog-article" />
      <article id="blog-article" className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <Link
          href="/blog"
          className="group inline-flex items-center gap-1 font-mono text-xs font-semibold uppercase tracking-wider text-accent-ink hover:underline"
        >
          <span aria-hidden className="transition-transform group-hover:-translate-x-0.5 motion-reduce:transform-none">←</span>{" "}
          {ui.back}
        </Link>

        <h1 className="mt-6 text-4xl font-extrabold leading-tight tracking-tight text-primary sm:text-5xl">
          {post.title}
        </h1>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-muted-foreground">
          {post.author_name ? <span>{post.author_name}</span> : null}
          {post.author_name && post.published_at ? <span aria-hidden>·</span> : null}
          {post.published_at ? <span className="text-accent-ink">{formatDate(post.published_at, intlLocale)}</span> : null}
          {post.reading_time_minutes ? <span>· {post.reading_time_minutes} {ui.readingTime}</span> : null}
        </div>

        {post.cover_image_url ? (
          <CreditedImage
            src={post.cover_image_url}
            alt={post.title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 48rem"
            className="object-cover"
            wrapperClassName="relative mt-8 aspect-[16/9] w-full rounded-xl border border-border bg-secondary"
          />
        ) : null}

        <div
          className="blog-content mt-10"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </article>
    </div>
  );
}
