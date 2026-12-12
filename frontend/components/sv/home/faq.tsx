import { faqAnswerParts, faqPlainAnswer, type FaqContent } from "@/lib/site/home/faq";
import { FaqSearch } from "./faq-search";

type Props = {
  c: FaqContent;
  /** h1 auf /faq, sonst h2. */
  as?: "h1" | "h2";
  /** Suchfeld und Themenfilter (nur /faq). */
  search?: boolean;
  /** Zweiter Link unter den Fragen, z. B. „Alle Fragen ansehen“ auf der Startseite. */
  allLabel?: string;
  allHref?: string;
};

/** FAQ-Akkordeon; Auf-/Zuklappen animiert global (behaviors/global.tsx). */
export function FaqSection({ c, as: Heading = "h2", search = false, allLabel, allHref }: Props) {
  const topics = search ? [...new Set(c.items.map((i) => i.topic).filter((t): t is string => !!t))] : [];
  return (
    <section className="faq" id={c.sectionId || "faq"}>
      <div className="container faq__inner">
        <div className="faq__header reveal">
          {c.eyebrow ? <p className="eyebrow faq__eyebrow">{c.eyebrow}</p> : null}
          <Heading className="section-title faq__title">{c.title}</Heading>
        </div>

        {search ? <FaqSearch topics={topics} /> : null}

        <div className="faq__list reveal--stagger">
          {c.items.map((item, i) => (
            <details
              key={item.question}
              className="faq__item reveal"
              open={c.firstOpen && i === 0}
              data-topic={item.topic || undefined}
              data-search={search ? `${item.question} ${faqPlainAnswer(item.answer)}`.toLowerCase() : undefined}
            >
              <summary className="faq__question">
                <span>{item.question}</span>
                <span className="faq__icon" aria-hidden="true">
                  +
                </span>
              </summary>
              <div className="faq__answer">
                <p>
                  {faqAnswerParts(item.answer).map((p, j) =>
                    p.href ? (
                      <a key={j} href={p.href} className="faq__inline-link">
                        {p.text}
                      </a>
                    ) : (
                      p.text
                    ),
                  )}
                </p>
              </div>
            </details>
          ))}
        </div>

        {c.footerText || c.ctaLabel || allLabel ? (
          <div className="faq__footer reveal">
            {c.footerText ? <p className="faq__footer-text">{c.footerText}</p> : null}
            <div className="faq__footer-actions">
              {allLabel && allHref ? (
                <a href={allHref} className="btn faq__all-btn">
                  {allLabel}
                </a>
              ) : null}
              {c.ctaLabel ? (
                <a href={c.ctaHref} className="btn btn--primary">
                  {c.ctaLabel}
                </a>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
