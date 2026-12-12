/* eslint-disable @next/next/no-img-element */
import type { ChanceContent } from "@/lib/site/home/chance";

/** „Ihre Kunden sind auf Instagram.“ (sections/chance.html). */
export function ChanceSection({ c }: { c: ChanceContent }) {
  return (
    <section className="chance" id="chance">
      <div className="chance__media" aria-hidden="true">
        {c.imageSrc ? <img src={c.imageSrc} alt={c.imageAlt} loading="lazy" width={750} height={1000} className="chance__bg-img" /> : null}
        <div className="chance__overlay" />
        {c.badgeStrong || c.badgeText ? (
          <p className="chance__badge">
            <strong>{c.badgeStrong}</strong> {c.badgeText}
          </p>
        ) : null}
      </div>
      <div className="container chance__inner">
        <div className="chance__content reveal">
          <span className="chance__bar" aria-hidden="true" />
          <h2 className="chance__headline">
            {c.title} {c.titleAccent ? <span className="chance__headline-accent">{c.titleAccent}</span> : null}
          </h2>
          <p className="chance__text">{c.text}</p>
          <div className="chance__actions">
            <a href={c.ctaHref} className="btn btn--primary" data-select-inquiry={c.ctaInquiry || undefined}>
              {c.ctaLabel}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
