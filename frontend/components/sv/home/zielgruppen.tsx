/* eslint-disable @next/next/no-img-element */
import type { ZielgruppenContent } from "@/lib/site/home/zielgruppen";

/** „Was Video für Sie erreicht“ (sections/zielgruppen.html), ohne Deko-Nummern in den Etiketten. */
export function ZielgruppenSection({ c }: { c: ZielgruppenContent }) {
  return (
    <section className="zielgruppen" id="zielgruppen">
      <div className="container zielgruppen__inner">
        <div className="zielgruppen__header reveal">
          {c.eyebrow ? <p className="eyebrow">{c.eyebrow}</p> : null}
          <h2 className="section-title zielgruppen__title">{c.title}</h2>
        </div>

        <div className="zielgruppen__grid reveal--stagger">
          {c.cards.map((card) => (
            <article key={card.title} className="zg-card reveal">
              <a href={card.href} className="zg-card__media-link" aria-label={card.mediaLabel || card.title}>
                <div className="zg-card__media">
                  {card.imageSrc ? (
                    <img src={card.imageSrc} alt={card.imageAlt} loading="lazy" style={{ objectPosition: card.imagePosition || "center center" }} />
                  ) : null}
                  <div className="zg-card__overlay" aria-hidden="true" />
                  {card.badge ? <span className="zg-card__badge">{card.badge}</span> : null}
                </div>
              </a>
              <div className="zg-card__body">
                <h3 className="zg-card__title">{card.title}</h3>
                <p className="zg-card__text">{card.text}</p>
                <a href={card.href} className="zg-card__link">
                  {card.linkLabel} <span aria-hidden="true">&rarr;</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
