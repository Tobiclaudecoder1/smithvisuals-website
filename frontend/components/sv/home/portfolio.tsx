/* eslint-disable @next/next/no-img-element */
import type { PortfolioContent } from "@/lib/site/home/portfolio";
import { HeadingWithTip } from "@/components/sv/info-tip";

/**
 * Ausgewählte Projekte (Entwurf: sections/portfolio.html). Die Leiste
 * `.pf-focus` und `data-cat` nutzt die Schnellauswahl im Kopfbereich
 * (js/hero-choices.js) zum Filtern.
 */
export function PortfolioSection({
  c,
  id = "portfolio",
  as: Heading = "h2",
}: {
  c: PortfolioContent;
  id?: string;
  as?: "h1" | "h2";
}) {
  return (
    <section className="portfolio" id={id}>
      <div className="container portfolio-intro__inner">
        {c.eyebrow ? <p className="eyebrow reveal">{c.eyebrow}</p> : null}
        <div className="reveal">
          <HeadingWithTip as={Heading} className="section-title" title={c.title} tip={c.lead} />
        </div>
      </div>
      <div className="container">
        <div className="pf-focus" hidden>
          <span className="pf-focus__label" />
          <button type="button" className="pf-focus__all">
            {c.showAllLabel}
          </button>
        </div>
        <ul className="portfolio__featured-grid reveal--stagger">
          {c.cards.map((card) => (
            <li key={card.title} className="portfolio__featured-card reveal" data-cat={card.categories || undefined}>
              <a className="portfolio__featured-link" href={card.href}>
                <div className="portfolio__featured-media">
                  {card.videoSrc ? (
                    <video
                      className="portfolio__img portfolio__media"
                      data-src={card.videoSrc}
                      poster={card.imageSrc || undefined}
                      muted
                      loop
                      playsInline
                      aria-label={card.imageAlt || undefined}
                    >
                      <track kind="captions" src="/assets/captions/none.vtt" srcLang="de" label="Keine Sprache" />
                    </video>
                  ) : (
                    <img
                      className="portfolio__img"
                      src={card.imageSrc}
                      alt={card.imageAlt}
                      loading="lazy"
                      width={1280}
                      height={1920}
                      style={card.imagePosition ? { objectPosition: card.imagePosition } : undefined}
                    />
                  )}
                  {card.tag ? <span className="portfolio__featured-tag">{card.tag}</span> : null}
                </div>
                <div className="portfolio__featured-body">
                  <h3 className="portfolio__featured-title">{card.title}</h3>
                  {card.sub ? <p className="portfolio__featured-sub">{card.sub}</p> : null}
                  {card.text ? <p className="portfolio__featured-desc">{card.text}</p> : null}
                  <span className="portfolio__featured-more">{c.moreLabel} &rarr;</span>
                </div>
              </a>
            </li>
          ))}
        </ul>

        {c.ctaLabel || c.allLabel ? (
          <div className="portfolio__cta-row">
            {c.allLabel ? (
              <a href={c.allHref} className="btn btn--ghost">
                {c.allLabel}
              </a>
            ) : null}
            {c.ctaLabel ? (
              <a href={c.ctaHref} className="btn btn--primary">
                {c.ctaLabel}
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
