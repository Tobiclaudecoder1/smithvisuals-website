/* eslint-disable @next/next/no-img-element */
import type { UspContent } from "@/lib/site/home/usp";

/** „So arbeite ich“ (Entwurf: sections/usp.html), ohne Deko-Nummern 01–03. */
export function UspSection({ c }: { c: UspContent }) {
  return (
    <section className="usp" id="so-arbeite-ich">
      <div className="container usp__inner">
        <div className="usp__header reveal">
          {c.eyebrow ? <p className="eyebrow">{c.eyebrow}</p> : null}
          <h2 className="section-title usp__title">{c.title}</h2>
        </div>

        <div className="usp__grid reveal--stagger">
          {c.cards.map((card) => (
            <article key={card.title} className={`usp__card${card.highlight ? " usp__card--highlight" : ""} reveal`}>
              <div className="usp__card-media">
                <img src={card.imageSrc} alt={card.imageAlt} loading="lazy" width={1920} height={1283} style={{ objectPosition: card.imagePosition || "center center" }} />
              </div>
              <div className="usp__card-body">
                <h3 className="usp__card-title">{card.title}</h3>
                <p className="usp__card-text">{card.text}</p>
              </div>
            </article>
          ))}
        </div>

        {c.quote ? (
          <blockquote className="usp__quote reveal">
            <p className="usp__quote-text">„{c.quote}“</p>
            {c.quoteAuthor ? <footer className="usp__quote-cite">{c.quoteAuthor}</footer> : null}
          </blockquote>
        ) : null}

        {c.techText ? (
          <p className="usp__tech reveal">
            {c.techLabel ? <strong>{c.techLabel}</strong> : null} {c.techText}
          </p>
        ) : null}
      </div>
    </section>
  );
}
