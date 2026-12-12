/* eslint-disable @next/next/no-img-element */
import type { KomplettContent } from "@/lib/site/home/komplett";

function KomplettIcon({ name }: { name: string }) {
  const p = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round", width: 20, height: 20 } as const;
  switch (name) {
    case "pen":
      return (
        <svg {...p}>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      );
    case "calendar":
      return (
        <svg {...p}>
          <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
          <line x1="16" y1="2" x2="16" y2="6" />
          <line x1="8" y1="2" x2="8" y2="6" />
          <line x1="3" y1="10" x2="21" y2="10" />
        </svg>
      );
    case "target":
      return (
        <svg {...p}>
          <circle cx="12" cy="12" r="10" />
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      );
    default:
      return (
        <svg {...p}>
          <rect x="2" y="7" width="13" height="10" rx="2" />
          <path d="M15 10.5 22 7v10l-7-3.5" />
        </svg>
      );
  }
}

/** Komplett-Betreuung (Entwurf: sections/komplett-betreuung.html). */
export function KomplettSection({ c }: { c: KomplettContent }) {
  return (
    <section className="komplett" id="komplett-betreuung">
      <div className="container komplett__inner">
        <div className="komplett__split reveal--stagger">
          <div className="komplett__media reveal">
            <img src={c.imageSrc} alt={c.imageAlt} loading="lazy" width={1283} height={1920} className="komplett__photo" />
          </div>

          <div className="komplett__content reveal">
            {c.eyebrow ? <p className="eyebrow">{c.eyebrow}</p> : null}
            <h2 className="section-title komplett__title">{c.title}</h2>
            <p className="komplett__lead">{c.lead}</p>

            <div className="komplett__grid">
              {c.items.map((item) => (
                <article key={item.title} className="komplett__item">
                  <div className="komplett__icon" aria-hidden="true">
                    <KomplettIcon name={item.icon} />
                  </div>
                  <div className="komplett__item-body">
                    <h3 className="komplett__item-title">{item.title}</h3>
                    <p className="komplett__item-text">{item.text}</p>
                  </div>
                </article>
              ))}
            </div>

            {c.note ? <p className="komplett__note">{c.note}</p> : null}

            <div className="komplett__actions">
              <a
                href={c.ctaHref}
                className="btn btn--primary"
                data-select-inquiry={c.ctaInquiry || undefined}
                data-paket-label={c.ctaPaket || undefined}
              >
                {c.ctaLabel}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
