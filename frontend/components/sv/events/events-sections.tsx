/* eslint-disable @next/next/no-img-element */
import { HeadingWithTip } from "@/components/sv/info-tip";
import type { EventsContent } from "@/lib/site/events-content";

/** Kopfbereich der Events-Seite (Entwurf: events/index.html, .ev-hero). */
export function EventsHero({ c }: { c: EventsContent["hero"] }) {
  return (
    <section className="ev-hero">
      <div className="ev-hero__media" aria-hidden="true">
        <img src={c.imageSrc} alt={c.imageAlt} width={1000} height={667} fetchPriority="high" className="ev-hero__bg-img" />
        <div className="ev-hero__overlay" />
      </div>
      <div className="container ev-hero__inner">
        {c.badge ? <span className="ev-hero__badge">{c.badge}</span> : null}
        <h1 className="section-title ev-hero__title">
          {c.title} {c.titleAccent ? <span className="ev-hero__accent">{c.titleAccent}</span> : null}
        </h1>
        {c.lead ? <p className="ev-hero__lead">{c.lead}</p> : null}
        <div className="ev-hero__actions">
          <a href="#kontakt" className="btn btn--primary" data-select-inquiry="Event">
            {c.ctaLabel}
          </a>
        </div>
      </div>
    </section>
  );
}

/** Formate und Vorteile (Entwurf: #event-videos). */
export function EventsFormate({ c }: { c: EventsContent["formate"] }) {
  return (
    <section className="ev-section" id="event-videos">
      <div className="container ev-section__inner">
        <div className="ev-section__header">
          {c.eyebrow ? <p className="eyebrow">{c.eyebrow}</p> : null}
          <HeadingWithTip title={c.title} tip={c.lead} />
        </div>

        <div className="ev-grid ev-grid--3">
          {c.cards.map((card) => (
            <article key={card.title} className="ev-card">
              <h3 className="ev-card__title">{card.title}</h3>
              <p className="ev-card__text">{card.text}</p>
            </article>
          ))}
        </div>

        <div className="ev-banner">
          {c.imageSrc ? (
            <img src={c.imageSrc} alt={c.imageAlt} loading="lazy" width={750} height={1000} className="ev-banner__img" />
          ) : null}
          <div className="ev-benefits">
            <h3 className="ev-benefits__title">{c.benefitsTitle}</h3>
            <ul className="ev-benefits__list">
              {c.benefits.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
