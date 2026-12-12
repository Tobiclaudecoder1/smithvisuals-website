/* eslint-disable @next/next/no-img-element */
import type { LeistungenContent } from "@/lib/site/home/leistungen";

/** Leistungen als Bento (Entwurf: sections/services.html). Erste Kachel groß. */
export function LeistungenSection({ c, as: Heading = "h2" }: { c: LeistungenContent; as?: "h1" | "h2" }) {
  return (
    <section className="services services--bento" id="services">
      <div className="container services__inner">
        <div className="services__header reveal">
          <Heading className="section-title services__bento-title">{c.title}</Heading>
        </div>

        <div className="services__bento-grid reveal--stagger">
          {c.cards.map((card, i) => (
            <article key={card.title} className={`services__bento-card${i === 0 ? " services__bento-card--large" : ""} reveal`}>
              <div className="services__bento-bg" aria-hidden="true">
                <img src={card.imageSrc} alt={card.imageAlt} loading="lazy" width={1000} height={563} className="services__bento-img" />
                <div className="services__bento-overlay" />
              </div>
              <div className="services__bento-content">
                <h3 className="services__bento-name">{card.title}</h3>
                <p className="services__bento-desc">{card.text}</p>
                {card.href ? (
                  <a href={card.href} className="services__bento-link" aria-label={card.linkLabel || card.title}>
                    <span className="services__bento-arrow">&rarr;</span>
                  </a>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
