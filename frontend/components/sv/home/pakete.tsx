import { HeadingWithTip } from "@/components/sv/info-tip";
import type { Paket, PaketeContent } from "@/lib/site/home/pakete";
import PaketModalBehavior from "@/components/sv/behaviors/paket-modal";

function PaketCard({ p, inGrid }: { p: Paket; inGrid: boolean }) {
  const cls = ["paket-card", inGrid ? "tilt-card" : "", p.highlight ? "paket-card--highlight" : "", inGrid ? "reveal" : ""]
    .filter(Boolean)
    .join(" ");
  return (
    <article className={cls} id={inGrid && p.anchor ? p.anchor : undefined}>
      <div className="paket-card__top">
        <p className="paket-card__audience">{p.audience}</p>
        <h3 className="paket-card__title">{p.title}</h3>
        {p.tagline ? <p className="paket-card__tagline">{p.tagline}</p> : null}
      </div>
      <ul className="paket-card__list">
        {p.features.map((f) => (
          <li key={f}>{f}</li>
        ))}
      </ul>
      <a href="#kontakt" className="paket-card__cta" data-select-inquiry={p.inquiry || undefined} data-paket-label={p.title}>
        {p.ctaLabel}
      </a>
    </article>
  );
}

/** „Pakete“ plus Paket-Fenster (öffnet über [data-open-paket-modal]). */
export function PaketeSection({ c }: { c: PaketeContent }) {
  return (
    <>
      <section className="pakete" id={c.sectionId || "pakete"}>
        <div className="container pakete__inner">
          <div className="pakete__header reveal">
            {c.eyebrow ? <p className="eyebrow">{c.eyebrow}</p> : null}
            <HeadingWithTip className="section-title pakete__title" title={c.title} tip={c.lead} />
          </div>

          {c.items.length === 1 ? (
            // Einzelnes Paket (Events-Seite): schmale Spalte statt Raster, wie im Entwurf.
            <div className="pakete__single">
              <PaketCard p={c.items[0]} inGrid />
            </div>
          ) : (
            <div className="pakete__grid reveal--stagger">
              {c.items.map((p) => (
                <PaketCard key={p.title} p={p} inGrid />
              ))}
            </div>
          )}

          {c.included.length > 0 ? (
            <div className="pakete__included reveal">
              <h3 className="pakete__included-title">{c.includedTitle}</h3>
              <ul className="pakete__included-list">
                {c.included.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </section>

      <div className="paket-modal" id="paket-modal" aria-hidden="true" inert>
        <div className="paket-modal__backdrop" data-modal-close="" />
        <div className="paket-modal__panel" role="dialog" aria-modal="true" aria-labelledby="paket-modal-title">
          <button type="button" className="paket-modal__close" data-modal-close="" aria-label="Schließen">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" width="24" height="24" aria-hidden="true" focusable="false">
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>

          <div className="paket-modal__header">
            {c.modalEyebrow ? <p className="eyebrow">{c.modalEyebrow}</p> : null}
            <h2 id="paket-modal-title" className="section-title paket-modal__title">
              {c.modalTitle}
            </h2>
          </div>

          <div className="paket-modal__cards">
            {c.items.map((p) => (
              <PaketCard key={p.title} p={p} inGrid={false} />
            ))}
          </div>

          {c.included.length > 0 ? (
            <div className="paket-modal__why">
              <h3 className="paket-modal__why-title">{c.includedTitle}</h3>
              <ul className="paket-modal__why-list">
                {c.included.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {c.modalFooter ? <p className="paket-modal__footer">{c.modalFooter}</p> : null}
        </div>
      </div>
      <PaketModalBehavior />
    </>
  );
}
